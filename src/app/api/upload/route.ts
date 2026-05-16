import { NextRequest, NextResponse } from 'next/server';
import { S3Storage } from 'coze-coding-dev-sdk';
import AdmZip from 'adm-zip';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    const documentCount = parseInt(formData.get('documentCount') as string) || 0;
    const imageCount = parseInt(formData.get('imageCount') as string) || 0;
    
    // 初始化存储
    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME,
      region: 'cn-beijing',
    });

    const documentUrls: string[] = [];
    const imageUrls: string[] = [];

    // 处理文档文件（支持多文件和压缩包）
    for (let i = 0; i < documentCount; i++) {
      const file = formData.get(`document_${i}`) as File | null;
      if (!file || file.size === 0) continue;

      // 检查是否是压缩包
      if (/\.(zip|rar|7z)$/i.test(file.name)) {
        try {
          // 解压压缩包
          const buffer = Buffer.from(await file.arrayBuffer());
          const zip = new AdmZip(buffer);
          const entries = zip.getEntries();

          for (const entry of entries) {
            if (entry.isDirectory) continue;
            
            const entryName = entry.entryName.toLowerCase();
            // 只处理文档文件
            if (/\.(pdf|doc|docx|txt|md|markdown)$/i.test(entryName)) {
              const content = entry.getData();
              const fileName = entry.entryName;
              
              const key = await storage.uploadFile({
                fileContent: content,
                fileName: `documents/${Date.now()}_${fileName}`,
                contentType: getContentType(fileName),
              });

              const url = await storage.generatePresignedUrl({
                key,
                expireTime: 3600,
              });

              documentUrls.push(url);
            }
          }
        } catch (err) {
          console.error('解压文档压缩包失败:', err);
        }
      } else {
        // 普通文档文件
        const buffer = Buffer.from(await file.arrayBuffer());
        
        const key = await storage.uploadFile({
          fileContent: buffer,
          fileName: `documents/${Date.now()}_${file.name}`,
          contentType: file.type || 'application/octet-stream',
        });

        const url = await storage.generatePresignedUrl({
          key,
          expireTime: 3600,
        });

        documentUrls.push(url);
      }
    }

    // 处理图片文件（支持多文件和压缩包）
    for (let i = 0; i < imageCount; i++) {
      const file = formData.get(`image_${i}`) as File | null;
      if (!file || file.size === 0) continue;

      // 检查是否是压缩包
      if (/\.(zip|rar|7z)$/i.test(file.name)) {
        try {
          // 解压压缩包
          const buffer = Buffer.from(await file.arrayBuffer());
          const zip = new AdmZip(buffer);
          const entries = zip.getEntries();

          for (const entry of entries) {
            if (entry.isDirectory) continue;
            
            const entryName = entry.entryName.toLowerCase();
            // 只处理图片文件
            if (/\.(png|jpg|jpeg|gif|webp|bmp)$/i.test(entryName)) {
              const content = entry.getData();
              const fileName = entry.entryName;
              
              const key = await storage.uploadFile({
                fileContent: content,
                fileName: `images/${Date.now()}_${fileName}`,
                contentType: getContentType(fileName),
              });

              const url = await storage.generatePresignedUrl({
                key,
                expireTime: 3600,
              });

              imageUrls.push(url);
            }
          }
        } catch (err) {
          console.error('解压图片压缩包失败:', err);
        }
      } else if (file.type.startsWith('image/')) {
        // 普通图片文件
        const buffer = Buffer.from(await file.arrayBuffer());
        
        const key = await storage.uploadFile({
          fileContent: buffer,
          fileName: `images/${Date.now()}_${file.name}`,
          contentType: file.type || 'image/jpeg',
        });

        const url = await storage.generatePresignedUrl({
          key,
          expireTime: 3600,
        });

        imageUrls.push(url);
      }
    }

    return NextResponse.json({
      success: true,
      documentUrls,
      imageUrls,
      documentCount: documentUrls.length,
      imageCount: imageUrls.length,
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: '文件上传失败', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// 获取文件MIME类型
function getContentType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase();
  const mimeTypes: Record<string, string> = {
    'pdf': 'application/pdf',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'txt': 'text/plain',
    'md': 'text/markdown',
    'markdown': 'text/markdown',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'webp': 'image/webp',
    'bmp': 'image/bmp',
  };
  return mimeTypes[ext || ''] || 'application/octet-stream';
}
