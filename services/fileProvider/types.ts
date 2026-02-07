/**
 * File Provider Interface
 *
 * Abstract interface for file access.
 * Allows different implementations for iCloud, Google Drive, local storage, etc.
 */

export interface FileInfo {
  path: string;
  name: string;
  isDirectory: boolean;
  modificationTime?: Date;
  size?: number;
}

export interface FileProvider {
  /**
   * List files in a directory
   */
  listFiles(directoryPath: string): Promise<FileInfo[]>;

  /**
   * List all markdown files recursively
   */
  listMarkdownFiles(directoryPath: string): Promise<FileInfo[]>;

  /**
   * Read file content
   */
  readFile(filePath: string): Promise<string>;

  /**
   * Write content to file
   */
  writeFile(filePath: string, content: string): Promise<void>;

  /**
   * Check if file exists
   */
  fileExists(filePath: string): Promise<boolean>;

  /**
   * Get file info
   */
  getFileInfo(filePath: string): Promise<FileInfo | null>;
}
