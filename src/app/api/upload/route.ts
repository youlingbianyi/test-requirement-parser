import { NextRequest, NextResponse } from 'next/server';
import { S3Storage, HeaderUtils } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    
    const document = formData.get('document') as File | null;
    const imageCount = parseInt(formData.get('imageCount') as string) || 0;
    
    // 初始化存储
    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME,
      region: 'cn-beijing',
    });

    let documentKey: string | null = null;
    let documentUrl: string | null = null;
    const imageUrls: string[] = [];

    // 上传文档
    if (document && document.size > 0) {
      const buffer = Buffer.from(await document.arrayBuffer());
      const fileName = document.name || 'document';
      
      documentKey = await storage.uploadFile({
        fileContent: buffer,
        fileName: `documents/${Date.now()}_${fileName}`,
        contentType: document.type || 'application/octet-stream',
      });

      documentUrl = await storage.generatePresignedUrl({
        key: documentKey,
        expireTime: 3600, // 1小时有效期
      });
    }

    // 上传图片
    for (let i = 0; i < imageCount; i++) {
      const image = formData.get(`image_${i}`) as File | null;
      if (image && image.size > 0) {
        const buffer = Buffer.from(await image.arrayBuffer());
        const fileName = image.name || `image_${i}.jpg`;
        
        const imageKey = await storage.uploadFile({
          fileContent: buffer,
          fileName: `images/${Date.now()}_${fileName}`,
          contentType: image.type || 'image/jpeg',
        });

        const imageUrl = await storage.generatePresignedUrl({
          key: imageKey,
          expireTime: 3600,
        });

        imageUrls.push(imageUrl);
      }
    }

    return NextResponse.json({
      success: true,
      documentKey,
      documentUrl,
      imageUrls,
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: '文件上传失败', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
