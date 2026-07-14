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
    mountedRef.current = true;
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
          if (!ctx) {
            resolve(file);
            return;
          }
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

  const clearUploadState = useCallback(() => {
    if (!mountedRef.current) return;
    setIsImageUploading(false);
    setUploadPreview(null);
  }, []);

  const handleImageUpload = useCallback(async (event) => {
    const input = event.currentTarget || event.target;
    const file = event.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      EventBus.emit('toast', {
        title: variables.getMessage('toasts.error') || '错误',
        message: variables.getMessage('widgets.search_type.image_search_invalid') || '请选择有效的图片文件',
      });
      input.value = '';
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

    let previewReader;
    try {
      // 生成预览图片
      previewReader = new FileReader();
      previewReader.onload = (e) => {
        if (mountedRef.current) {
          setUploadPreview(e.target.result);
        }
      };
      previewReader.readAsDataURL(file);

      // 检查是否启用压缩（默认启用）
      const shouldCompress = localStorage.get('compressUploadImage') !== 'false';
      const uploadFile = shouldCompress ? await compressImage(file) : file;
      const openInNewTab = localStorage.get('searchOpenInNewTab') === 'true';
      const imageEngineId = localStorage.get('imageEngine') || 'default';
      const defaultReverseEngine = localStorage.get('reverseImageEngine') || 'yandex';
      const reverseImageEngines = {
        google: {
          action: GOOGLE_LENS_UPLOAD_URL,
          fieldName: 'encoded_image',
        },
        yandex: {
          isSpecial: true,
        },
      };
      const effectiveEngineId = reverseImageEngines[imageEngineId]
        ? imageEngineId
        : defaultReverseEngine;
      const uploadConfig = reverseImageEngines[effectiveEngineId];

      if (!uploadConfig) {
        EventBus.emit('toast', {
          title: variables.getMessage('toasts.error') || '错误',
          message: variables.getMessage('widgets.search_type.image_search_unsupported')
            || '当前引擎不支持以图搜图',
        });
        return;
      }

      if (uploadConfig.isSpecial) {
        const response = await fetch(YANDEX_IMAGE_UPLOAD_URL, {
          method: 'POST',
          headers: {
            Accept: '*/*',
            'Content-Type': uploadFile.type || 'image/jpeg',
          },
          body: uploadFile,
        });

        if (!response.ok) {
          throw new Error(`Yandex upload failed with status: ${response.status}`);
        }

        const data = await response.json();
        if (!data.url) {
          throw new Error('No URL in Yandex response');
        }

        const searchUrl = getYandexImageSearchUrl(data.url);
        if (mountedRef.current) {
          if (openInNewTab) {
            window.open(searchUrl, '_blank', 'noopener,noreferrer');
          } else {
            window.location.href = searchUrl;
          }
        }
        return;
      }

      const form = document.createElement('form');
      form.method = 'POST';
      form.action = uploadConfig.action;
      form.enctype = 'multipart/form-data';
      form.target = openInNewTab ? '_blank' : '_self';
      form.rel = 'noopener noreferrer';
      form.style.display = 'none';

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.name = uploadConfig.fieldName;

      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(uploadFile);
      fileInput.files = dataTransfer.files;
      form.appendChild(fileInput);

      document.body.appendChild(form);
      if (mountedRef.current) {
        form.submit();
      }

      registerTimeout(() => {
        if (document.body.contains(form)) {
          document.body.removeChild(form);
        }
      }, 100);
    } catch (error) {
      logger.error('Reverse image upload failed:', error);
      EventBus.emit('toast', {
        title: variables.getMessage('toasts.error') || '以图搜图失败',
        message: variables.getMessage('widgets.search_type.image_search_failed')
          || '图片上传失败，请稍后重试',
      });
    } finally {
      if (previewReader) {
        previewReader.onload = null;
        if (previewReader.readyState === FileReader.LOADING) {
          previewReader.abort();
        }
      }
      clearUploadState();
      input.value = '';
    }
  }, [clearUploadState, compressImage, registerTimeout, searchStackRef]);

  return {
    imageInputRef,
    isImageUploading,
    uploadPreview,
    previewPlacement,
    handleImageUploadClick,
    handleImageUpload,
  };
}
