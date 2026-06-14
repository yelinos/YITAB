import { useCallback, useEffect, useRef, useState } from 'react';
import { logger } from 'utils/logger';
import { local as localStorage } from 'utils/storage';
import EventBus from 'utils/eventbus';
import variables from 'config/variables';
import {
  GOOGLE_LENS_UPLOAD_URL,
  YANDEX_IMAGE_UPLOAD_URL,
  getYandexImageSearchUrl,
} from 'config/urls';

export default function useImageUpload({ searchStackRef }) {
  const imageInputRef = useRef(null);
  const mountedRef = useRef(true);
  const timeoutIdsRef = useRef([]);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [uploadPreview, setUploadPreview] = useState(null);
  const [previewPlacement, setPreviewPlacement] = useState('top');

  const registerTimeout = useCallback((callback, delay) => {
    const id = setTimeout(callback, delay);
    timeoutIdsRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      timeoutIdsRef.current.forEach(clearTimeout);
      timeoutIdsRef.current = [];
    };
  }, []);

  // 以图搜图功能
  const handleImageUploadClick = useCallback(() => {
    imageInputRef.current?.click();
  }, []);

  // 压缩图片以加快上传速度（目标约1MB）
  const compressImage = useCallback((file, maxSize = 2000, quality = 0.85) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          // 计算压缩后的尺寸
          let { width, height } = img;
          if (width > maxSize || height > maxSize) {
            if (width > height) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            } else {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }

          // 使用 Canvas 压缩
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // 转换为 Blob
          canvas.toBlob(
            (blob) => {
              if (blob) {
                // 创建新的 File 对象
                const compressedFile = new File([blob], file.name, {
                  type: 'image/jpeg',
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                resolve(file); // 压缩失败则使用原图
              }
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = () => resolve(file);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  }, []);

  const handleImageUpload = useCallback(async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      EventBus.emit('toast', {
        title: variables.getMessage('toasts.error') || '错误',
        message: variables.getMessage('widgets.search_type.image_search_invalid') || '请选择有效的图片文件',
      });
      event.target.value = '';
      return;
    }

    setIsImageUploading(true);

    // 计算预览位置：检查搜索栏上方是否有足够空间
    if (searchStackRef.current && mountedRef.current) {
      const rect = searchStackRef.current.getBoundingClientRect();
      const spaceAbove = rect.top;
      const previewHeight = 80; // 预览图高度 + margin
      setPreviewPlacement(spaceAbove >= previewHeight ? 'top' : 'bottom');
    }

    // 生成预览图片
    const reader = new FileReader();
    reader.onload = (e) => {
      if (mountedRef.current) {
        setUploadPreview(e.target.result);
      }
    };
    reader.readAsDataURL(file);

    // 检查是否启用压缩（默认启用）
    const shouldCompress = localStorage.get('compressUploadImage') !== 'false';
    const uploadFile = shouldCompress ? await compressImage(file) : file;
    const openInNewTab = localStorage.get('searchOpenInNewTab') === 'true';

    // 获取当前图片搜索引擎
    const imageEngineId = localStorage.get('imageEngine') || 'default';

    // 获取默认以图搜图引擎（用于不支持以图搜图的引擎）
    const defaultReverseEngine = localStorage.get('reverseImageEngine') || 'yandex';

    // 支持以图搜图的引擎列表（仅包含支持直接上传的引擎）
    const reverseImageEngines = {
      google: {
        action: GOOGLE_LENS_UPLOAD_URL,
        fieldName: 'encoded_image',
      },
      // Yandex 配置仅保留供逻辑判断，实际上传走特殊通道
      yandex: {
        isSpecial: true,
      },
    };

    // 确定实际使用的引擎：如果当前引擎支持以图搜图则使用当前引擎，否则使用默认引擎
    const effectiveEngineId = reverseImageEngines[imageEngineId] ? imageEngineId : defaultReverseEngine;

    // 特殊处理：使用后台 Fetch 上传 (Yandex)
    if (reverseImageEngines[effectiveEngineId]?.isSpecial) {
      try {
        let searchUrl;

        // Yandex 处理逻辑
        if (effectiveEngineId === 'yandex') {
          // Yandex images-apphost API 需要 raw binary body
          const response = await fetch(YANDEX_IMAGE_UPLOAD_URL, {
            method: 'POST',
            headers: {
              'Accept': '*/*',
              'Content-Type': uploadFile.type || 'image/jpeg',
            },
            body: uploadFile,
          });

          if (!response.ok) {
            throw new Error(`Yandex upload failed with status: ${response.status}`);
          }

          const data = await response.json();
          const url = data.url;
          if (!url) throw new Error('No URL in Yandex response');

          searchUrl = getYandexImageSearchUrl(url);
        }

        if (searchUrl && mountedRef.current) {
          if (openInNewTab) {
            window.open(searchUrl, '_blank');
          } else {
            window.location.href = searchUrl;
          }
        }
      } catch (error) {
        logger.error(`${effectiveEngineId} upload failed:`, error);
        EventBus.emit('toast', {
          title: variables.getMessage('toasts.error') || '以图搜图失败',
          message: variables.getMessage('widgets.search_type.image_search_failed') || '图片上传失败，请稍后重试',
        });
      }

      // 清理状态
      if (openInNewTab) {
        registerTimeout(() => {
          if (!mountedRef.current) return;
          setIsImageUploading(false);
          setUploadPreview(null);
        }, 3000);
      }
      event.target.value = '';
      return;
    }

    // 普通表单提交逻辑 (Google 等)
    const uploadConfig = reverseImageEngines[effectiveEngineId];

    // 如果没有找到配置，提示用户并清理状态
    if (!uploadConfig) {
      EventBus.emit('toast', {
        title: variables.getMessage('toasts.error') || '错误',
        message: variables.getMessage('widgets.search_type.image_search_unsupported') || '当前引擎不支持以图搜图',
      });
      if (mountedRef.current) {
        setIsImageUploading(false);
        setUploadPreview(null);
      }
      event.target.value = '';
      return;
    }

    // 创建上传表单
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = uploadConfig.action;
    form.enctype = 'multipart/form-data';
    form.target = openInNewTab ? '_blank' : '_self';
    form.style.display = 'none';

    // 创建文件输入
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.name = uploadConfig.fieldName;

    // 使用 DataTransfer 设置压缩后的文件
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(uploadFile);
    fileInput.files = dataTransfer.files;
    form.appendChild(fileInput);

    if (uploadConfig.fields) {
      Object.entries(uploadConfig.fields).forEach(([name, value]) => {
        const hiddenInput = document.createElement('input');
        hiddenInput.type = 'hidden';
        hiddenInput.name = name;
        hiddenInput.value = value;
        form.appendChild(hiddenInput);
      });
    }

    document.body.appendChild(form);

    if (mountedRef.current) {
      form.submit();
    }

    // 延迟移除表单
    if (document.body.contains(form)) {
      registerTimeout(() => {
        if (document.body.contains(form)) {
          document.body.removeChild(form);
        }
      }, 100);
    }

    // 如果在新标签页打开，需要手动清除预览状态
    if (openInNewTab) {
      registerTimeout(() => {
        if (!mountedRef.current) return;
        setIsImageUploading(false);
        setUploadPreview(null);
      }, 3000);
    }
    // 如果在当前页面跳转，页面会刷新，状态自动清除

    // 重置原始 input
    event.target.value = '';
  }, [compressImage, registerTimeout]);

  return {
    imageInputRef,
    isImageUploading,
    uploadPreview,
    previewPlacement,
    handleImageUploadClick,
    handleImageUpload,
  };
}
