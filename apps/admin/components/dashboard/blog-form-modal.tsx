'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Card } from '@/components/ui/card'
import { Loader2, Save, CheckCircle2, AlertCircle, Newspaper, ImagePlus, X } from 'lucide-react'
import { ModalHeader, AlertModalHeader, ModalSectionDivider } from '@/components/dashboard/modal-header'
import { MarkdownPreview } from '@/components/dashboard/markdown-preview'
import { createBlog, updateBlog, uploadBlogImage, blogImageUrl, Blog, BlogStatus } from '@/app/lib/blog-api'
import { getCookie } from '@/app/lib/cookies'
import {
    Dialog,
    DialogContent,
    DialogFooter,
} from '@/components/ui/dialog'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogFooter,
} from "@/components/ui/alert-dialog"

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const slugify = (value: string) =>
    value
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80)

const emptyForm = {
    title: '',
    slug: '',
    excerpt: '',
    category: '',
    author: 'Team Iconic Rome Tickets',
    cover_image: '',
    content: '',
    status: 'draft' as BlogStatus,
}

interface BlogFormModalProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    /** The post to edit; omit to create a new one. */
    blog?: Blog | null
    onSaved?: () => void
}

export function BlogFormModal({ open, onOpenChange, blog, onSaved }: BlogFormModalProps) {
    const isEditMode = !!blog
    const [isLoading, setIsLoading] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [formData, setFormData] = useState(emptyForm)
    // While creating, the slug follows the title until the user edits it.
    const [slugTouched, setSlugTouched] = useState(false)

    const [alertConfig, setAlertConfig] = useState<{
        show: boolean;
        title: string;
        message: string;
        type: 'success' | 'error';
    }>({
        show: false,
        title: '',
        message: '',
        type: 'success'
    })

    useEffect(() => {
        if (!open) return
        if (blog) {
            setFormData({
                title: blog.title,
                slug: blog.slug,
                excerpt: blog.excerpt,
                category: blog.category,
                author: blog.author,
                cover_image: blog.cover_image,
                content: blog.content,
                status: blog.status,
            })
            setSlugTouched(true)
        } else {
            setFormData(emptyForm)
            setSlugTouched(false)
        }
    }, [open, blog])

    const formatErrors = (err: any, fallback: string) => {
        if (!err || typeof err !== 'object') return fallback
        return Object.entries(err).map(([key, value]) => {
            if (Array.isArray(value)) return `${key}: ${value.join(', ')}`
            return `${key}: ${value}`
        }).join('\n') || fallback
    }

    const showError = (message: string) =>
        setAlertConfig({ show: true, title: 'Error', message, type: 'error' })

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return

        if (!ALLOWED_TYPES.includes(file.type)) {
            showError('Upload a PNG, JPG, WEBP or GIF image.')
            return
        }
        if (file.size > MAX_IMAGE_BYTES) {
            showError('Image must be 5MB or smaller.')
            return
        }

        try {
            setIsUploading(true)
            const token = getCookie('access_token')
            if (!token) throw new Error('Authentication token not found.')
            const { file: path } = await uploadBlogImage(token, file)
            setFormData((prev) => ({ ...prev, cover_image: path }))
        } catch (err: any) {
            console.error('Cover upload error:', err)
            showError(formatErrors(err?.file ? { file: err.file } : err, 'Failed to upload image.'))
        } finally {
            setIsUploading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)

        try {
            const token = getCookie('access_token')
            if (!token) throw new Error('Authentication token not found.')

            const { slug, ...rest } = formData
            const payload = slug.trim() ? { ...rest, slug: slug.trim() } : rest

            if (blog) {
                await updateBlog(token, blog.id, payload)
            } else {
                await createBlog(token, payload)
            }

            setAlertConfig({
                show: true,
                title: 'Success',
                message: isEditMode ? 'Blog post updated successfully.' : 'Blog post created successfully.',
                type: 'success'
            })
        } catch (err: any) {
            console.error('Save blog error:', err)
            showError(formatErrors(err, `Failed to ${isEditMode ? 'update' : 'create'} blog post. Please try again.`))
        } finally {
            setIsLoading(false)
        }
    }

    const isPublished = formData.status === 'published'

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-6xl max-h-[90vh] p-0 gap-0 flex flex-col overflow-hidden">
                    <div className="px-6 py-5 border-b border-border/70 bg-warm-wash">
                        <ModalHeader
                            icon={Newspaper}
                            title={isEditMode ? 'Update Blog Post' : 'Create New Blog Post'}
                            description={
                                isEditMode
                                    ? 'Revise the article before republishing it'
                                    : 'Write a new article for the travel journal'
                            }
                        />
                    </div>

                    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="blog-title" className="text-foreground font-semibold">Title</Label>
                                    <Input
                                        id="blog-title"
                                        placeholder="Enter the article headline"
                                        value={formData.title}
                                        onChange={(e) => {
                                            const title = e.target.value
                                            setFormData((prev) => ({
                                                ...prev,
                                                title,
                                                slug: slugTouched ? prev.slug : slugify(title),
                                            }))
                                        }}
                                        className="h-11 border-border bg-background/60"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="blog-slug" className="text-foreground font-semibold">Slug</Label>
                                    <Input
                                        id="blog-slug"
                                        placeholder="generated-from-title"
                                        value={formData.slug}
                                        onChange={(e) => {
                                            setSlugTouched(true)
                                            setFormData({ ...formData, slug: e.target.value })
                                        }}
                                        className="h-11 border-border bg-background/60 font-mono text-sm"
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        URL: /blog/{formData.slug || slugify(formData.title) || '…'}
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="blog-category" className="text-foreground font-semibold">Category</Label>
                                    <Input
                                        id="blog-category"
                                        placeholder="e.g. Travel Tips"
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        className="h-11 border-border bg-background/60"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="blog-author" className="text-foreground font-semibold">Author</Label>
                                    <Input
                                        id="blog-author"
                                        placeholder="Author name"
                                        value={formData.author}
                                        onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                                        className="h-11 border-border bg-background/60"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="blog-status" className="text-foreground font-semibold">Status</Label>
                                    <div className="flex h-11 items-center gap-3 rounded-md border border-border bg-background/60 px-3">
                                        <Switch
                                            id="blog-status"
                                            checked={isPublished}
                                            onCheckedChange={(checked) =>
                                                setFormData({ ...formData, status: checked ? 'published' : 'draft' })
                                            }
                                            className="cursor-pointer"
                                        />
                                        <span className="text-sm text-foreground">
                                            {isPublished ? 'Published — visible on the website' : 'Draft — hidden from the website'}
                                        </span>
                                    </div>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="blog-excerpt" className="text-foreground font-semibold">Excerpt</Label>
                                    <Textarea
                                        id="blog-excerpt"
                                        placeholder="A short summary shown on the blog cards"
                                        value={formData.excerpt}
                                        onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                                        className="min-h-[80px] border-border bg-background/60 leading-relaxed"
                                    />
                                </div>
                            </div>

                            <ModalSectionDivider label="Cover image" />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                <Card className="p-6 border-dashed border-2 border-border bg-card/20 hover:bg-card/30 transition-colors gap-0">
                                    <div className="flex flex-col items-center justify-center space-y-4">
                                        <div className="p-4 bg-primary/10 rounded-full">
                                            {isUploading ? <Loader2 className="animate-spin text-primary" size={28} /> : <ImagePlus className="text-primary" size={28} />}
                                        </div>
                                        <div className="text-center">
                                            <p className="font-semibold">{isUploading ? 'Uploading...' : 'Upload Cover Image'}</p>
                                            <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WEBP or GIF (Max 5MB)</p>
                                        </div>
                                        <Input
                                            id="blog-image-upload"
                                            type="file"
                                            className="hidden"
                                            onChange={handleImageUpload}
                                            disabled={isUploading}
                                            accept="image/png,image/jpeg,image/webp,image/gif"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => document.getElementById('blog-image-upload')?.click()}
                                            disabled={isUploading}
                                            className="cursor-pointer border-primary text-primary hover:bg-primary/10"
                                        >
                                            {isUploading ? 'Please wait...' : 'Select Image'}
                                        </Button>
                                    </div>
                                </Card>

                                {formData.cover_image ? (
                                    <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-border bg-secondary shadow-sm">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={blogImageUrl(formData.cover_image)}
                                            alt="Cover preview"
                                            className="w-full h-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, cover_image: '' })}
                                            className="cursor-pointer absolute top-2 right-2 p-1.5 bg-destructive/90 text-white rounded-full shadow-lg hover:bg-destructive"
                                            aria-label="Remove cover image"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex aspect-[16/9] items-center justify-center rounded-lg border border-dashed border-border bg-secondary/30 text-sm text-muted-foreground">
                                        No cover image yet
                                    </div>
                                )}
                            </div>

                            <ModalSectionDivider label="Content" />

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="blog-content" className="text-foreground font-semibold">Markdown</Label>
                                    <Textarea
                                        id="blog-content"
                                        placeholder={'## Section heading\n\nWrite your article in Markdown…'}
                                        value={formData.content}
                                        onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                        className="min-h-[420px] border-border bg-background/60 font-mono text-sm leading-relaxed"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-foreground font-semibold">Preview</Label>
                                    <div className="min-h-[420px] max-h-[560px] overflow-y-auto rounded-md border border-border bg-secondary/25 px-5 py-4">
                                        {formData.content.trim() ? (
                                            <MarkdownPreview content={formData.content} />
                                        ) : (
                                            <p className="text-sm text-muted-foreground">The rendered article appears here as you type.</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="px-6 py-4 border-t border-border/70 bg-secondary/30 flex items-center gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                className="h-11 px-6 border-border font-semibold rounded-lg cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={isLoading || isUploading}
                                className="h-11 px-8 bg-primary text-primary-foreground hover:bg-primary/90 font-semibold rounded-lg flex items-center gap-2 cursor-pointer shadow-lg shadow-primary/15"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="animate-spin" size={20} />
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Save size={20} />
                                        {isEditMode ? 'Update Post' : 'Create Post'}
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={alertConfig.show}
                onOpenChange={(v) => setAlertConfig({ ...alertConfig, show: v })}
            >
                <AlertDialogContent className="max-w-md">
                    <AlertModalHeader
                        icon={alertConfig.type === 'success' ? CheckCircle2 : AlertCircle}
                        tone={alertConfig.type === 'success' ? 'success' : 'destructive'}
                        title={alertConfig.title}
                        description={alertConfig.message}
                    />
                    <AlertDialogFooter>
                        <AlertDialogAction
                            onClick={() => {
                                setAlertConfig({ ...alertConfig, show: false })
                                if (alertConfig.type === 'success') {
                                    onOpenChange(false)
                                    onSaved?.()
                                }
                            }}
                            className={`cursor-pointer ${alertConfig.type === 'success' ? 'bg-primary hover:bg-primary/90' : 'bg-destructive hover:bg-destructive/90'} text-white border-0 px-8`}
                        >
                            {alertConfig.type === 'success' ? 'Continue' : 'Okay'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
