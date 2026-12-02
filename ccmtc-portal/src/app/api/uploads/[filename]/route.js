import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { sanitizeDownloadName, contentDisposition } from '@/lib/downloadName.mjs';

const MIME_TYPES = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
  '.zip': 'application/zip',
  '.rar': 'application/x-rar-compressed',
  '.7z': 'application/x-7z-compressed',
};

export async function GET(request, { params }) {
  try {
    const { filename } = await params;
    
    // Security: resolve path and prevent directory traversal
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    const filePath = path.resolve(uploadsDir, filename);

    if (!filePath.startsWith(uploadsDir)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const ext = path.extname(filePath).toLowerCase();
    const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
    const fileBuffer = fs.readFileSync(filePath);

    // Dynamic headers: allow PDFs and images to view inline, force download for others
    const inlineTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml', 'text/plain'];
    // ?name= 帶原始檔名（見 src/lib/downloadName.mjs）；沒帶就用伺服器上的檔名
    const downloadName = sanitizeDownloadName(request.nextUrl.searchParams.get('name'), ext) || path.basename(filePath);
    const disposition = contentDisposition(inlineTypes.includes(mimeType) ? 'inline' : 'attachment', downloadName);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Disposition': disposition,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('File serve error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
