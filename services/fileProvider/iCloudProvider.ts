/**
 * iCloud File Provider
 *
 * Provides file access to iCloud Drive folders on iOS.
 * Uses expo-file-system and expo-document-picker.
 *
 * In development/simulator mode, falls back to local Documents folder.
 */

import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import Constants from 'expo-constants';
import { FileProvider, FileInfo } from './types';

// Check if running in simulator/development
const isSimulator = !Constants.isDevice;
const DEV_FOLDER_NAME = '_learning'; // Folder name in Documents for dev mode

export class iCloudFileProvider implements FileProvider {
  private basePath: string | null = null;

  /**
   * Get the development folder path (Documents/_learning)
   */
  getDevFolderPath(): string {
    return `${FileSystem.documentDirectory}${DEV_FOLDER_NAME}`;
  }

  /**
   * Check if dev folder exists and has content
   */
  async hasDevFolder(): Promise<boolean> {
    if (!isSimulator) return false;
    const devPath = this.getDevFolderPath();
    const info = await FileSystem.getInfoAsync(devPath);
    return info.exists && (info.isDirectory ?? false);
  }

  /**
   * Pick a folder using the system document picker
   * Returns the folder URI for future access
   *
   * In simulator mode, automatically returns the dev folder if it exists
   */
  async pickFolder(): Promise<string | null> {
    try {
      // In simulator, use the dev folder if available
      if (isSimulator && await this.hasDevFolder()) {
        const devPath = this.getDevFolderPath();
        console.log('[Dev Mode] Using local Documents folder:', devPath);
        this.basePath = devPath;
        return devPath;
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: false,
      });

      if (result.canceled) {
        return null;
      }

      // For folder access, we need to use the directory picker
      // Note: expo-document-picker doesn't directly support folder picking
      // We'll use the file's parent directory as the base path
      const fileUri = result.assets[0].uri;
      const lastSlash = fileUri.lastIndexOf('/');
      const folderUri = fileUri.substring(0, lastSlash);

      this.basePath = folderUri;
      return folderUri;
    } catch (error) {
      console.error('Error picking folder:', error);
      return null;
    }
  }

  /**
   * Set the base path for file operations
   */
  setBasePath(path: string): void {
    this.basePath = path;
  }

  /**
   * Get the current base path
   */
  getBasePath(): string | null {
    return this.basePath;
  }

  async listFiles(directoryPath: string): Promise<FileInfo[]> {
    try {
      console.log('[FileProvider] Listing files in:', directoryPath);
      const files = await FileSystem.readDirectoryAsync(directoryPath);
      console.log('[FileProvider] Found files:', files);

      const fileInfos: FileInfo[] = [];
      for (const fileName of files) {
        const filePath = `${directoryPath}/${fileName}`;
        const info = await FileSystem.getInfoAsync(filePath);

        if (info.exists) {
          fileInfos.push({
            path: filePath,
            name: fileName,
            isDirectory: info.isDirectory ?? false,
            modificationTime: (info as any).modificationTime
              ? new Date((info as any).modificationTime * 1000)
              : undefined,
            size: (info as any).size,
          });
        }
      }

      return fileInfos;
    } catch (error) {
      console.error('Error listing files:', error);
      return [];
    }
  }

  async listMarkdownFiles(directoryPath: string): Promise<FileInfo[]> {
    const allFiles: FileInfo[] = [];

    const processDirectory = async (dirPath: string): Promise<void> => {
      const files = await this.listFiles(dirPath);

      for (const file of files) {
        if (file.isDirectory) {
          // Skip hidden directories
          if (!file.name.startsWith('.')) {
            await processDirectory(file.path);
          }
        } else if (file.name.toLowerCase().endsWith('.md')) {
          allFiles.push(file);
        }
      }
    };

    await processDirectory(directoryPath);
    return allFiles;
  }

  async readFile(filePath: string): Promise<string> {
    try {
      const content = await FileSystem.readAsStringAsync(filePath);
      return content;
    } catch (error) {
      console.error('Error reading file:', error);
      throw new Error(`Failed to read file: ${filePath}`);
    }
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    try {
      await FileSystem.writeAsStringAsync(filePath, content);
    } catch (error) {
      console.error('Error writing file:', error);
      throw new Error(`Failed to write file: ${filePath}`);
    }
  }

  async fileExists(filePath: string): Promise<boolean> {
    try {
      const info = await FileSystem.getInfoAsync(filePath);
      return info.exists;
    } catch {
      return false;
    }
  }

  async getFileInfo(filePath: string): Promise<FileInfo | null> {
    try {
      const info = await FileSystem.getInfoAsync(filePath);
      if (!info.exists) return null;

      const name = filePath.split('/').pop() || '';

      return {
        path: filePath,
        name,
        isDirectory: info.isDirectory ?? false,
        modificationTime: (info as any).modificationTime
          ? new Date((info as any).modificationTime * 1000)
          : undefined,
        size: (info as any).size,
      };
    } catch {
      return null;
    }
  }
}

// Singleton instance
let providerInstance: iCloudFileProvider | null = null;

export function getFileProvider(): iCloudFileProvider {
  if (!providerInstance) {
    providerInstance = new iCloudFileProvider();
  }
  return providerInstance;
}
