import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'

/**
 * R2 Storage Service for Cloudflare R2
 * Used for storing user avatars with time-based organization
 */

export interface R2Config {
    accountId: string
    accessKeyId: string
    secretAccessKey: string
    bucketName: string
}

export class R2Service {
    private s3Client: S3Client
    private bucketName: string

    constructor(config: R2Config) {
        this.bucketName = config.bucketName

        // R2 is S3-compatible
        this.s3Client = new S3Client({
            region: 'auto',
            endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
            credentials: {
                accessKeyId: config.accessKeyId,
                secretAccessKey: config.secretAccessKey
            }
        })
    }

    /**
     * Upload avatar to R2
     * Organizes files by year/month for better management
     * @returns Public URL of uploaded file
     */
    async uploadAvatar(file: Buffer, userId: string, mimeType: string): Promise<string> {
        const now = new Date()
        const year = now.getFullYear()
        const month = String(now.getMonth() + 1).padStart(2, '0')

        // Generate unique filename
        const ext = this.getExtensionFromMimeType(mimeType)
        const filename = `${userId}-${Date.now()}${ext}`

        // Organize by time: avatars/2025/11/user-123456.jpg
        const key = `avatars/${year}/${month}/${filename}`

        const command = new PutObjectCommand({
            Bucket: this.bucketName,
            Key: key,
            Body: file,
            ContentType: mimeType,
            // Make publicly readable
            ACL: 'public-read'
        })

        await this.s3Client.send(command)

        // Return public URL
        // For custom domain: https://cdn.yourdomain.com/avatars/2025/11/user-123456.jpg
        // For R2 public URL: https://pub-xxx.r2.dev/avatars/2025/11/user-123456.jpg
        return `https://pub-${this.bucketName}.r2.dev/${key}`
    }

    /**
     * Delete avatar from R2
     */
    async deleteAvatar(url: string): Promise<void> {
        try {
            // Extract key from URL
            const key = this.extractKeyFromUrl(url)
            if (!key) {
                throw new Error('Invalid R2 URL')
            }

            const command = new DeleteObjectCommand({
                Bucket: this.bucketName,
                Key: key
            })

            await this.s3Client.send(command)
        } catch (e) {
            console.error('Failed to delete avatar from R2:', e)
            // Don't throw - deletion is best effort
        }
    }

    private getExtensionFromMimeType(mimeType: string): string {
        const map: Record<string, string> = {
            'image/jpeg': '.jpg',
            'image/jpg': '.jpg',
            'image/png': '.png',
            'image/gif': '.gif',
            'image/webp': '.webp'
        }
        return map[mimeType] || '.jpg'
    }

    private extractKeyFromUrl(url: string): string | null {
        // Extract key from https://pub-xxx.r2.dev/avatars/2025/11/file.jpg
        // or https://cdn.yourdomain.com/avatars/2025/11/file.jpg
        const match = url.match(/\/avatars\/(.+)$/)
        return match ? `avatars/${match[1]}` : null
    }
}

/**
 * Helper function to validate image file
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    const maxSize = 5 * 1024 * 1024 // 5MB

    if (!allowedTypes.includes(file.type)) {
        return { valid: false, error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.' }
    }

    if (file.size > maxSize) {
        return { valid: false, error: 'File too large. Maximum size is 5MB.' }
    }

    return { valid: true }
}
