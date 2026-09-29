/**
 * FileReader 的 Promise 封装。
 * 读文本与读 DataURL 的包装此前在设置导入、背景上传与 FileUpload 组件
 * 三处各写一份,行为细节(编码、abort 处理)略有出入,现统一实现。
 */

const readFileWith = (file, method, ...args) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error(`Failed to read file via ${method}`));
    reader.onabort = () => reject(new Error('File reading was cancelled'));
    reader[method](file, ...args);
  });

export const readFileAsText = (file, encoding) => readFileWith(file, 'readAsText', encoding);

export const readFileAsDataURL = (file) => readFileWith(file, 'readAsDataURL');
