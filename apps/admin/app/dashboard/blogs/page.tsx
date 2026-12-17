'use client'

import { useAuth } from '@/app/contexts/auth-context'
import React, { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog'
import { Plus, Loader2, Edit, Trash2, CheckCircle2, AlertCircle, Search, RotateCcw, ImageOff } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { MotionTableRow, staggerIn } from '@/components/motion'
import { BlogFormModal } from '@/components/dashboard/blog-form-modal'
import { PageHeader } from '@/components/dashboard/page-header'
import { StatusBadge } from '@/components/dashboard/status-badge'
import { EmptyState } from '@/components/dashboard/empty-state'
import { AlertModalHeader } from '@/components/dashboard/modal-header'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { getBlogs, getBlogDetail, deleteBlog, blogImageUrl, Blog } from '@/app/lib/blog-api'
import { getCookie } from '@/app/lib/cookies'

const ITEMS_PER_PAGE = 10

export default function BlogsPage() {
  const { can } = useAuth()
  const canWrite = can('blogs', 'write')
  const canDelete = can('blogs', 'delete')
  const reduceMotion = useReducedMotion()
  const [blogs, setBlogs] = useState<Blog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [searchValue, setSearchValue] = useState('')
  const [search, setSearch] = useState('')

  // Create / edit share one modal; editingBlog is null when creating
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null)

  // Delete State
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [blogToDelete, setBlogToDelete] = useState<Blog | null>(null)

  // Alert State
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

  // A silent refresh keeps the list on screen (no spinner) after a change.
  const fetchBlogs = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true)
      const token = getCookie('access_token')
      if (token) {
        const response = await getBlogs(token, currentPage, search)
        setBlogs(response.results)
        setTotalCount(response.count)
      }
    } catch (err) {
      console.error('Failed to fetch blogs:', err)
    } finally {
      setIsLoading(false)
    }
  }, [currentPage, search])

  useEffect(() => {
    fetchBlogs()
  }, [fetchBlogs])

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE)

  const handleSearch = () => {
    setCurrentPage(1)
    setSearch(searchValue.trim())
  }

  const handleReset = () => {
    setCurrentPage(1)
    setSearchValue('')
    setSearch('')
  }

  const handleOpenCreate = () => {
    setEditingBlog(null)
    setIsFormOpen(true)
  }

  const handleOpenEdit = async (blog: Blog) => {
    try {
      setIsProcessing(true)
      const token = getCookie('access_token')
      if (!token) throw new Error('Auth token not found')

      setEditingBlog(await getBlogDetail(token, blog.id))
      setIsFormOpen(true)
    } catch (err) {
      console.error('Failed to fetch blog detail:', err)
      setAlertConfig({
        show: true,
        title: 'Error',
        message: 'Failed to fetch latest blog details.',
        type: 'error'
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDeleteBlog = async () => {
    if (!blogToDelete) return
    try {
      setIsProcessing(true)
      const token = getCookie('access_token')
      if (!token) throw new Error('Auth token not found')

      await deleteBlog(token, blogToDelete.id)

      // Remove it in place; no reload or success pop-up needed.
      setBlogs(prev => prev.filter(b => b.id !== blogToDelete.id))
      setTotalCount(prev => Math.max(0, prev - 1))
      if (blogs.length === 1 && currentPage > 1) {
        setCurrentPage(currentPage - 1)
      } else {
        fetchBlogs(true)
      }
    } catch (err) {
      console.error('Deletion error:', err)
      setAlertConfig({
        show: true,
        title: 'Error',
        message: 'Failed to delete blog post.',
        type: 'error'
      })
    } finally {
      setIsProcessing(false)
      setIsDeleteDialogOpen(false)
      setBlogToDelete(null)
    }
  }

  const formatDate = (value: string | null) =>
    value
      ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      : '—'

  return (
    <div className="space-y-6 sm:space-y-8 pb-8">
      {/* Page Header */}
      <PageHeader
        eyebrow="Content"
        title="Blogs"
        description="Write and publish articles for the travel journal"
        actions={
          canWrite && (<Button
            onClick={handleOpenCreate}
            className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 whitespace-nowrap text-sm sm:text-base px-4 py-2 h-10 sm:h-11 rounded-lg cursor-pointer transition-all active:scale-95 shadow-lg shadow-primary/15"
          >
            <Plus size={20} />
            Create Post
          </Button>)
        }
      />

      {/* Search Toolbar */}
      <Card className="p-3 sm:p-4 gap-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search posts..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="pl-9 h-10 border-border bg-background/60"
              aria-label="Search posts"
            />
          </div>
          <Button
            onClick={handleSearch}
            className="h-10 px-4 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
          >
            Search
          </Button>
          <Button
            variant="ghost"
            onClick={handleReset}
            className="h-10 px-3 text-muted-foreground hover:text-foreground flex items-center gap-2 cursor-pointer"
            title="Reset Search"
          >
            <RotateCcw size={16} />
            Reset
          </Button>
        </div>
      </Card>

      {/* Blogs Table */}
      <Card className="border-border/80 overflow-hidden shadow-warm p-0 gap-0">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-12 flex justify-center items-center">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border bg-secondary/50 hover:bg-secondary/50">
                  <TableHead className="pl-5">Post</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Published</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {blogs.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="p-0">
                      <EmptyState
                        title={search ? 'No posts match your search' : 'No blog posts yet'}
                        description={search ? 'Try a different search term.' : 'Create a post to start the travel journal.'}
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  blogs.map((blog, i) => (
                    <MotionTableRow
                      key={`${currentPage}-${blog.id}`}
                      className="border-border/70 hover:bg-accent/35 transition-colors"
                      {...staggerIn(i, reduceMotion, 0.03)}
                    >
                      <TableCell className="pl-5 py-3">
                        <div className="flex items-center gap-3 min-w-[260px]">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-secondary flex items-center justify-center">
                            {blog.cover_image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={blogImageUrl(blog.cover_image)} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <ImageOff size={16} className="text-muted-foreground" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground text-xs sm:text-sm line-clamp-1 max-w-[340px]">{blog.title}</p>
                            <p className="text-xs text-muted-foreground font-mono truncate max-w-[340px]">/blog/{blog.slug}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs sm:text-sm">{blog.category || '—'}</TableCell>
                      <TableCell>
                        <StatusBadge
                          status={blog.status}
                          tone={blog.status === 'published' ? 'success' : 'neutral'}
                        />
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs sm:text-sm whitespace-nowrap">{formatDate(blog.published_at)}</TableCell>
                      <TableCell className="text-muted-foreground text-xs sm:text-sm whitespace-nowrap">{formatDate(blog.updated_at)}</TableCell>
                      <TableCell className="pr-5">
                        <div className="flex justify-end gap-1.5">
                          {canWrite && (<Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon-sm"
                                disabled={isProcessing}
                                onClick={() => handleOpenEdit(blog)}
                                className="border-border text-muted-foreground hover:text-primary hover:bg-primary/10 bg-transparent rounded-lg cursor-pointer"
                                aria-label={`Edit "${blog.title}"`}
                              >
                                <Edit size={15} />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit post</TooltipContent>
                          </Tooltip>)}
                          {canDelete && (<Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon-sm"
                                disabled={isProcessing}
                                onClick={() => {
                                  setBlogToDelete(blog)
                                  setIsDeleteDialogOpen(true)
                                }}
                                className="border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 bg-transparent rounded-lg cursor-pointer"
                                aria-label={`Delete "${blog.title}"`}
                              >
                                <Trash2 size={15} />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Delete post</TooltipContent>
                          </Tooltip>)}
                        </div>
                      </TableCell>
                    </MotionTableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </div>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 px-2">
          <div className="text-sm text-muted-foreground order-2 sm:order-1">
            Page {currentPage} of {totalPages} ({totalCount} total posts)
          </div>
          <div className="flex items-center gap-2 overflow-x-auto order-1 sm:order-2">
            <Button
              variant="outline"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              className="border-border text-sm h-10 px-4 flex-shrink-0"
            >
              Previous
            </Button>

            <div className="flex gap-1 flex-shrink-0">
              {Array.from({ length: totalPages }).map((_, i) => (
                <Button
                  key={i + 1}
                  variant={currentPage === i + 1 ? 'default' : 'outline'}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`cursor-pointer text-sm h-10 w-10 p-0 rounded-lg ${currentPage === i + 1
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/15'
                    : 'border-border hover:bg-secondary'
                    }`}
                >
                  {i + 1}
                </Button>
              ))}
            </div>

            <Button
              variant="outline"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              className="border-border text-sm h-10 px-4 flex-shrink-0"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <BlogFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        blog={editingBlog}
        onSaved={() => fetchBlogs(true)}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="max-w-md border-destructive/20">
          <AlertModalHeader
            icon={Trash2}
            tone="destructive"
            title={`Delete post "${blogToDelete?.title}"?`}
            description="This permanently removes the article from the website and cannot be undone."
          />
          <AlertDialogFooter className="gap-3">
            <AlertDialogCancel className="cursor-pointer border-border h-10 px-5 rounded-lg font-semibold transition-all">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteBlog}
              disabled={isProcessing}
              className="cursor-pointer bg-destructive hover:bg-destructive/90 text-white border-0 h-10 px-6 rounded-lg font-semibold shadow-lg shadow-destructive/15 transition-all active:scale-95"
            >
              {isProcessing ? <Loader2 className="animate-spin" size={20} /> : 'Delete Post'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Alert Dialog Feedback */}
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
              onClick={() => setAlertConfig({ ...alertConfig, show: false })}
              className={`cursor-pointer ${alertConfig.type === 'success' ? 'bg-primary hover:bg-primary/90 shadow-primary/15' : 'bg-destructive hover:bg-destructive/90 shadow-destructive/15'} text-white border-0 px-8 h-10 rounded-lg font-semibold shadow-lg transition-all active:scale-95`}
            >
              Dismiss
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
