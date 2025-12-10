export interface UploadResponse {
  success: boolean;
  message: string;
  data?: {
    filename: string;
    originalName: string;
    size: number;
    uploadedAt: string;
    storjUrl: string;
  };
  error?: string;
}

export interface MultipleUploadResponse {
  success: boolean;
  message: string;
  data?: Array<{
    filename: string;
    originalName: string;
    size: number;
    uploadedAt: string;
    storjUrl: string;
  }>;
  error?: string;
}