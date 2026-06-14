/**
 * It creates a link to a file, and then clicks it
 * @param data - the data you want to save
 * @param [filename=file] - the name of the file to be saved
 * @param [type=text/json] - the type of file you want to save.
 */
export function saveFile(data, filename = 'file', type = 'text/json') {
  if (typeof data === 'object') {
    data = JSON.stringify(data, undefined, 4);
  }

  const blob = new Blob([data], { type });
  const url = window.URL.createObjectURL(blob);

  const event = document.createEvent('MouseEvents');
  const a = document.createElement('a');

  a.href = url;
  a.download = filename;
  a.dataset.downloadurl = [type, a.download, a.href].join(':');

  event.initMouseEvent(
    'click',
    true,
    false,
    window,
    0,
    0,
    0,
    0,
    0,
    false,
    false,
    false,
    false,
    0,
    null,
  );
  a.dispatchEvent(event);

  // 释放 Blob URL，避免内存堆积。
  window.URL.revokeObjectURL(url);
}
