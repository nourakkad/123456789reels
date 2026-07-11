import * as FileSystem from 'expo-file-system';

export async function getLocalFileSize(uri, reportedSize) {
  if (reportedSize != null && reportedSize > 0) return reportedSize;
  if (!uri) return null;

  try {
    const info = await FileSystem.getInfoAsync(uri, { size: true });
    if (info.exists && info.size != null) return info.size;
  } catch {
    // Fall back to server-side limits when size cannot be read.
  }

  return null;
}
