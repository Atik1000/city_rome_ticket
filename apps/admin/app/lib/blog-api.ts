const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    (typeof window === "undefined" ? "http://127.0.0.1:8000/api/v1" : "/api/v1");

export type BlogStatus = 'draft' | 'published';

export interface Blog {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    cover_image: string;
    author: string;
    category: string;
    status: BlogStatus;
    published_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface BlogResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Blog[];
}

export type BlogPayload = Partial<
    Pick<Blog, 'title' | 'slug' | 'excerpt' | 'content' | 'cover_image' | 'author' | 'category' | 'status'>
>;

/**
 * Get blog posts
 * @param token Authentication token
 * @param page Optional page number for pagination
 * @param search Optional search term (title, slug, category, author)
 * @returns Paginated blogs response
 */
export const getBlogs = async (token: string, page?: number, search?: string): Promise<BlogResponse> => {
    const params = new URLSearchParams();
    if (page) params.set('page', String(page));
    if (search) params.set('search', search);
    const query = params.toString();

    const response = await fetch(`${API_BASE_URL}/blog${query ? `?${query}` : ''}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as BlogResponse;
};

/**
 * Get single blog post
 * @param token Authentication token
 * @param id Blog ID
 * @returns Blog detail
 */
export const getBlogDetail = async (token: string, id: number): Promise<Blog> => {
    const response = await fetch(`${API_BASE_URL}/blog/${id}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as Blog;
};

/**
 * Create a blog post
 * @param token Authentication token
 * @param data Blog fields; slug is generated from the title when omitted
 * @returns Created blog
 */
export const createBlog = async (token: string, data: BlogPayload): Promise<Blog> => {
    const response = await fetch(`${API_BASE_URL}/blog`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as Blog;
};

/**
 * Update a blog post
 * @param token Authentication token
 * @param id Blog ID
 * @param data Fields to update
 * @returns Updated blog
 */
export const updateBlog = async (token: string, id: number, data: BlogPayload): Promise<Blog> => {
    const response = await fetch(`${API_BASE_URL}/blog/${id}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as Blog;
};

/**
 * Delete a blog post
 * @param token Authentication token
 * @param id Blog ID
 */
export const deleteBlog = async (token: string, id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/blog/${id}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`,
        },
    });

    if (!response.ok) {
        const responseData = await response.json().catch(() => ({}));
        throw responseData;
    }
};

/**
 * Upload a blog cover image
 * @param token Authentication token
 * @param file Image file (PNG, JPG, WEBP or GIF, max 5MB)
 * @returns Public path of the stored file
 */
export const uploadBlogImage = async (token: string, file: File): Promise<{ file: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/blog/image`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
        },
        body: formData,
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as { file: string };
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://iconicrometours.com';

/**
 * Resolve a cover image for display in the panel. Uploads (/api/v1/files/…)
 * are served by both apps, but other root-relative paths such as /blogs/*.png
 * only exist in the public site's static assets.
 */
export const blogImageUrl = (src: string): string =>
    src.startsWith('/') && !src.startsWith('/api/') ? `${SITE_URL}${src}` : src;
