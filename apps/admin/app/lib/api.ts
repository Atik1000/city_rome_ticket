const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    (typeof window === "undefined" ? "http://127.0.0.1:8000/api/v1" : "/api/v1");

import type { Scopes } from "@iconic/db/permissions";

export interface LoginResponse {
    refresh: string;
    access: string;
}

export interface ApiErrorResponse {
    detail?: string[];
    email?: string[];
    password?: string[];
    [key: string]: string[] | undefined;
}

export interface TourLocation {
    id: number;
    name: string;
    description: string;
    created_at: string;
}

export interface TourImage {
    id: number;
    file: string;
    status: string;
}

export interface TourDate {
    id: number;
    date: string;
    /** false = paused: hidden from customers, takes no bookings. */
    is_active: boolean;
    created_at: string;
    tour_plan: number;
    /** Number of time slots on this date (admin date list only). */
    time_count?: number;
}

export interface TourDateResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TourDate[];
}

export interface TourTime {
    id: number;
    tour_date: {
        id: number;
        date: string;
        is_active: boolean;
        created_at: string;
        tour_plan: number;
    };
    start_time: string;
    end_time: string | null;
    available_adults: number;
    available_children: number;
    available_infants: number;
    available_youth: number;
    available_student_eu: number;
    /** false = paused: hidden from customers. */
    is_active: boolean;
    /** Still listed on the website, but not bookable. */
    sold_out: boolean;
    created_at: string;
}

export interface TourTimeResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TourTime[];
}

export interface TourPlan {
    id: number;
    locations: TourLocation[];
    images: TourImage[];
    title: string;
    description: string;
    max_adults: number;
    price_adult: string;
    adult_age_min: number;
    adult_age_max: number;
    max_children: number;
    price_child: string;
    child_age_min: number;
    child_age_max: number;
    max_infants: number;
    price_infant: string;
    infant_age_min: number;
    infant_age_max: number;
    max_youth: number;
    price_youth: string;
    youth_age_min: number;
    youth_age_max: number;
    max_student_eu: number;
    price_student_eu: string;
    student_eu_age_min: number;
    student_eu_age_max: number;
    meeting_location_line: string;
    meeting_location_description: string;
    contact_name: string;
    contact_whatsapp: string;
    contact_email: string;
    skip_the_line: boolean;
    free_cancellation: boolean;
    pickup_included: boolean;
    /** "live" = live guide in English (default), "audio" = audio guide. */
    guide_type?: "live" | "audio";
    highlights: string[];
    full_description: string | null;
    includes: string[];
    excludes: string[];
    not_suitable_for: string[];
    not_allowed: string[];
    know_before_you_go: string[];
    duration_hours_min: number | null;
    duration_hours_max: number | null;
    /** Ready-to-show text such as "2 - 3 hours"; null when no duration is set. */
    duration_label: string | null;
    status: string;
    is_active: boolean;
    image_ids?: number[];
    location_ids?: number[];
    created_at: string;
    updated_at: string;
}

export interface TourPlanResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TourPlan[];
}

export interface Notice {
    id: number;
    title: string;
    description: string;
    is_active: boolean;
}

export interface NoticeResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Notice[];
}

export interface TravelerDetail {
    name: string;
    email?: string;
}

export interface BookingItem {
    id: number;
    num_adults: number;
    num_children: number;
    num_infants: number;
    num_youth: number;
    num_student_eu: number;
    item_price: string;
    /** "active" | "cancelled" (cancelled by the customer from their booking history). */
    status?: string;
    cancelled_reason?: string | null;
    cancelled_at?: string | null;
    created_at: string;
    booking: number;
    tour_plan: number | TourPlan;
    time_slot: number | TourTime;
}

/** One entry of the status history: who changed the status, and when. */
export interface StatusLog {
    id: number;
    from_status: string | null;
    to_status: string;
    reason: string | null;
    actor_type: 'admin' | 'customer';
    actor_name: string;
    created_at: string;
}

export interface Booking {
    id: number;
    /** Only on the single-booking detail response. */
    status_logs?: StatusLog[];
    items: BookingItem[];
    user_type: string;
    total_price: string;
    traveler_details: TravelerDetail[];
    status: string;
    cancelled_reason: string | null;
    booked_by_admin: boolean;
    created_at: string;
    updated_at: string;
    user: number | null;
    guest_user: number | null;
    full_name?: string | null;
    email?: string | null;
    phone?: string | null;
    country?: string | null;
}

export interface BookingResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Booking[];
}

export interface ContactRequest {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    status: string;
    cancelled_reason: string | null;
    created_at?: string;
    /** Only on the single-request detail response. */
    status_logs?: StatusLog[];
}

export interface ContactRequestResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: ContactRequest[];
}

export interface AuthUser {
    id?: string | number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string | null;
    password?: string;
    role: string;
    /** What this admin may do per topic. */
    scopes?: Scopes;
    /** Owner account: every scope, plus user management and company settings. */
    full_access?: boolean;
}

export interface AuthUserResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: AuthUser[];
}

export interface DashboardStats {
    total_bookings: number;
    completed_bookings: number;
    completion_rate: string;
    total_income: number;
    total_client_request: number;
}

/**
 * Handle API login for admin
 * @param data Login credentials
 * @returns Response data or throws error
 */
export const loginAdmin = async (data: Record<string, string>): Promise<LoginResponse> => {
    const response = await fetch(`${API_BASE_URL}/admin/token/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData as ApiErrorResponse;
    }

    return responseData as LoginResponse;
};

/**
 * Get tour plans
 * @param token Authentication token
 * @returns Tour plans response
 */
export const getTourPlans = async (token: string): Promise<TourPlanResponse> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/`, {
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

    return responseData as TourPlanResponse;
};

/**
 * Get a single tour plan detail
 * @param token Authentication token
 * @param id Tour plan ID
 * @returns Tour plan detail
 */
export const getTourPlanDetail = async (token: string, id: string): Promise<TourPlan> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/${id}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
    });

    const responseData = await response.json();

    return responseData as TourPlan;
};

/**
 * Create a new tour plan
 * @param token Authentication token
 * @param data Tour plan data
 * @returns Created tour plan
 */
export const createTourPlan = async (token: string, data: Partial<TourPlan>): Promise<TourPlan> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/`, {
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

    return responseData as TourPlan;
};

/**
 * Update an existing tour plan
 * @param token Authentication token
 * @param id Tour plan ID
 * @param data Updated tour plan data
 * @returns Updated tour plan
 */
export const updateTourPlan = async (token: string, id: string, data: Partial<TourPlan>): Promise<TourPlan> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/${id}`, {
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

    return responseData as TourPlan;
};
/**
 * Delete an existing tour plan
 * @param token Authentication token
 * @param id Tour plan ID
 */
export const deleteTourPlan = async (token: string, id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/${id}`, {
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
 * Upload a tour image
 * @param token Authentication token
 * @param file Image file to upload
 * @returns Uploaded image details
 */
export const uploadTourImage = async (token: string, file: File): Promise<TourImage> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/tour/image/`, {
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

    return responseData as TourImage;
};

/**
 * Delete a tour image
 * @param token Authentication token
 * @param id Image ID to delete
 */
export const deleteTourImage = async (token: string, id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/tour/image/${id}`, {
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
 * Create a new tour location
 * @param token Authentication token
 * @param data Location data (name, description)
 * @returns Created location details
 */
export const createTourLocation = async (token: string, data: { name: string, description: string }): Promise<TourLocation> => {
    const response = await fetch(`${API_BASE_URL}/tour/location/`, {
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

    return responseData as TourLocation;
};

/**
 * Update a tour location
 * @param token Authentication token
 * @param id Location ID to update
 * @param data Updated location data
 * @returns Updated location details
 */
export const updateTourLocation = async (token: string, id: number, data: { name: string, description: string }): Promise<TourLocation> => {
    const response = await fetch(`${API_BASE_URL}/tour/location/${id}`, {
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

    return responseData as TourLocation;
};

/**
 * Delete a tour location
 * @param token Authentication token
 * @param id Location ID to delete
 */
export const deleteTourLocation = async (token: string, id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/tour/location/${id}`, {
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
 * Get tour times for a specific tour date
 * @param token Authentication token
 * @param tourDateId Tour date ID
 * @returns Tour times response
 */
export const getTourTimes = async (token: string, tourDateId: string): Promise<TourTimeResponse> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/date/time/${tourDateId}`, {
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

    return responseData as TourTimeResponse;
};

/**
 * Create a new tour time slot
 * @param token Authentication token
 * @param tourDateId Tour date ID
 * @param data Tour time data
 * @returns Created tour time
 */
export const createTourTime = async (token: string, tourDateId: string, data: any): Promise<TourTime> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/date/time/${tourDateId}`, {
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

    return responseData as TourTime;
};

/**
 * Update an existing tour time slot
 * @param token Authentication token
 * @param tourDateId Tour date ID
 * @param timeId Time slot ID
 * @param data Updated tour time data
 * @returns Updated tour time
 */
export const updateTourTime = async (token: string, tourDateId: string, timeId: string, data: any): Promise<TourTime> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/date/time/${tourDateId}/${timeId}`, {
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

    return responseData as TourTime;
};

/**
 * Delete a tour time slot
 * @param token Authentication token
 * @param tourDateId Tour date ID
 * @param timeId Time slot ID
 */
export const deleteTourTime = async (token: string, tourDateId: string, timeId: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/date/time/${tourDateId}/${timeId}`, {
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
 * Get all notices
 * @param token Authentication token
 * @returns Notices response
 */
export const getNotices = async (token: string): Promise<NoticeResponse> => {
    const response = await fetch(`${API_BASE_URL}/tour/notice/`, {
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

    return responseData as NoticeResponse;
};

/**
 * Get single notice detail
 * @param token Authentication token
 * @param id Notice ID
 * @returns Notice detail
 */
export const getNoticeDetail = async (token: string, id: string): Promise<Notice> => {
    const response = await fetch(`${API_BASE_URL}/tour/notice/${id}`, {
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

    return responseData as Notice;
};

/**
 * Create a new notice
 * @param token Authentication token
 * @param data Notice data (title, description)
 * @returns Created notice details
 */
export const createNotice = async (token: string, data: { title: string, description: string }): Promise<Notice> => {
    const response = await fetch(`${API_BASE_URL}/tour/notice/`, {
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

    return responseData as Notice;
};

/**
 * Update an existing notice
 * @param token Authentication token
 * @param id Notice ID
 * @param data Updated notice data (title, description, is_active)
 * @returns Updated notice details
 */
export const updateNotice = async (token: string, id: string, data: Partial<Notice>): Promise<Notice> => {
    const response = await fetch(`${API_BASE_URL}/tour/notice/${id}`, {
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

    return responseData as Notice;
};

/**
 * Delete an existing notice
 * @param token Authentication token
 * @param id Notice ID
 */
export const deleteNotice = async (token: string, id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/tour/notice/${id}`, {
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
 * Get bookings
 * @param token Authentication token
 * @param page Optional page number for pagination
 * @returns Bookings response
 */
export const getBookings = async (
    token: string,
    page?: number,
    search?: string,
    created_at_from?: string,
    created_at_to?: string
): Promise<BookingResponse> => {
    let url = `${API_BASE_URL}/tour/booking/`;
    const params = new URLSearchParams();

    if (page) params.append('page', page.toString());
    if (search) params.append('search', search);
    if (created_at_from) params.append('created_at_from', created_at_from);
    if (created_at_to) params.append('created_at_to', created_at_to);

    const queryString = params.toString();
    if (queryString) {
        url += `?${queryString}`;
    }

    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as BookingResponse;
};

/**
 * Get contact requests
 * @param token Authentication token
 * @param search Optional search query
 * @returns Contact requests response
 */
export const getContactRequests = async (token: string, search?: string): Promise<ContactRequestResponse> => {
    let url = `${API_BASE_URL}/tour/contacts/`;
    if (search) {
        url += `?search=${encodeURIComponent(search)}`;
    }

    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as ContactRequestResponse;
};

/**
 * Get tour dates for a specific tour plan
 * @param tourId Tour plan ID
 * @returns Tour dates response
 */
export const getTourDates = async (tourId: string): Promise<TourDateResponse> => {
    const response = await fetch(`${API_BASE_URL}/tour/plan/date/${tourId}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as TourDateResponse;
};

/**
 * Create a new booking
 * @param payload Booking payload
 * @param token Optional authentication token
 * @returns Created booking details
 */
export const createBooking = async (payload: any, token?: string): Promise<any> => {
    const headers: HeadersInit = {
        "Content-Type": "application/json",
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/tour/booking/`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(payload),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData;
};

/**
 * Get a single booking detail
 * @param token Authentication token
 * @param id Booking ID
 * @returns Booking detail
 */
export const getBookingById = async (token: string, id: string): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/tour/booking/${id}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as Booking;
};
/**
 * Update a booking status
 * @param token Authentication token
 * @param id Booking ID
 * @param data Patch data (e.g., { status: 'in_review', cancelled_reason: 'User requested' })
 * @returns Updated booking details
 */
export const updateBookingStatus = async (token: string, id: number, data: { status: string, cancelled_reason?: string | null }): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/tour/booking/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as Booking;
};
/**
 * Update a booking
 * @param token Authentication token
 * @param id Booking ID
 * @param data Patch data
 * @returns Updated booking details
 */
export const updateBooking = async (token: string, id: string, data: any): Promise<Booking> => {
    const response = await fetch(`${API_BASE_URL}/tour/booking/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as Booking;
};

/**
 * Update a booking item
 * @param token Authentication token
 * @param id Item ID
 * @param data Patch data
 * @returns Updated item details
 */
export const updateBookingItem = async (token: string, id: string, data: any): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/tour/booking/items/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData;
};
/**
 * Update a contact request status
 * @param token Authentication token
 * @param id Request ID
 * @param data Patch data (e.g., { status: 'completed', cancelled_reason: 'Resolved' })
 * @returns Updated contact request details
 */
export const updateContactRequestStatus = async (token: string, id: string | number, data: { status: string, cancelled_reason?: string | null }): Promise<ContactRequest> => {
    const response = await fetch(`${API_BASE_URL}/tour/contacts/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as ContactRequest;
};

/**
 * Get auth users
 * @param token Authentication token
 * @returns Auth users response
 */
export const getAuthUsers = async (token: string): Promise<AuthUserResponse> => {
    const response = await fetch(`${API_BASE_URL}/auth/users/`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as AuthUserResponse;
};

/**
 * Create a new auth user
 * @param token Authentication token
 * @param data User data (first_name, last_name, email, phone, password, role)
 * @returns Created user details
 */
export const createAuthUser = async (token: string, data: AuthUser): Promise<AuthUser> => {
    const response = await fetch(`${API_BASE_URL}/auth/users/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as AuthUser;
};

/**
 * Get a single auth user detail
 * @param token Authentication token
 * @param id User ID or email
 * @returns User details
 */
export const getAuthUserDetail = async (token: string, id: string): Promise<AuthUser> => {
    const response = await fetch(`${API_BASE_URL}/auth/users/${id}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as AuthUser;
};

/**
 * Update an existing auth user
 * @param token Authentication token
 * @param id User ID or email
 * @param data Partial user data
 * @returns Updated user details
 */
export const updateAuthUser = async (token: string, id: string, data: Partial<AuthUser>): Promise<AuthUser> => {
    const response = await fetch(`${API_BASE_URL}/auth/users/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as AuthUser;
};

/**
 * Delete an auth user
 * @param token Authentication token
 * @param id User ID or email
 */
export const deleteAuthUser = async (token: string, id: string | number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/auth/users/${id}`, {
        method: "DELETE",
        headers: {
            "Authorization": `Bearer ${token}`
        },
    });

    if (!response.ok) {
        const responseData = await response.json().catch(() => ({}));
        throw responseData;
    }
};

/**
 * Get current user profile detail
 * @param token Authentication token
 * @returns User profile details
 */
export const getCurrentUser = async (token: string): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/me/`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData;
};

/**
 * Get dashboard statistics
 * @param token Authentication token
 * @returns Dashboard statistics
 */
export const getDashboardStats = async (token: string): Promise<DashboardStats> => {
    const response = await fetch(`${API_BASE_URL}/dashboard`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });

    const responseData = await response.json();

    if (!response.ok) {
        throw responseData;
    }

    return responseData as DashboardStats;
};

/** Company Info shown on the public website; every field is optional ("" = not set). */
export interface CompanyInfo {
    email: string;
    phone: string;
    facebook: string;
    instagram: string;
    tiktok: string;
}

export const getCompanyInfo = async (token: string): Promise<CompanyInfo> => {
    const response = await fetch(`${API_BASE_URL}/settings/company`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
    });
    const responseData = await response.json();
    if (!response.ok) throw responseData;
    return responseData as CompanyInfo;
};

export const updateCompanyInfo = async (token: string, data: CompanyInfo): Promise<CompanyInfo> => {
    const response = await fetch(`${API_BASE_URL}/settings/company`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(data),
    });
    const responseData = await response.json();
    if (!response.ok) throw responseData;
    return responseData as CompanyInfo;
};

/** Shared by the calls below: JSON request with the admin token, throws the error body. */
async function request<T>(token: string, path: string, method: string, body?: unknown): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (response.status === 204) return undefined as T;
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw data;
    return data as T;
}

/** First readable message out of an API error body ({detail} or {field: [msg]}). */
export function apiErrorMessage(err: unknown, fallback: string): string {
    if (err && typeof err === "object") {
        const e = err as Record<string, unknown>;
        if (typeof e.detail === "string") return e.detail;
        for (const value of Object.values(e)) {
            if (Array.isArray(value) && typeof value[0] === "string") return value[0];
        }
    }
    return fallback;
}

export const deleteBooking = (token: string, id: number | string) =>
    request<void>(token, `/tour/booking/${id}`, "DELETE");

/** A contact request with its status history. */
export const getContactRequest = (token: string, id: number | string) =>
    request<ContactRequest>(token, `/tour/contacts/${id}`, "GET");

export const deleteContactRequest = (token: string, id: number | string) =>
    request<void>(token, `/tour/contacts/${id}`, "DELETE");

/** Delete a tour date and its time slots (refused while bookings use them). */
export const deleteTourDateById = (token: string, tourId: number | string, dateId: number | string) =>
    request<void>(token, `/tour/plan/date/${tourId}/${dateId}`, "DELETE");

/** Pause (is_active: false) or resume a tour date. */
export const updateTourDate = (token: string, tourId: number | string, dateId: number | string, data: { is_active: boolean }) =>
    request<TourDate>(token, `/tour/plan/date/${tourId}/${dateId}`, "PATCH", data);

export interface BulkDatesPayload {
    date_from: string;
    date_to: string;
    /** 0 = Sunday … 6 = Saturday. Omit for every day in the range. */
    weekdays?: number[];
    /** Start times, "HH:MM". */
    times: string[];
    available_adults: number;
    available_children: number;
    available_infants: number;
    available_youth: number;
    /** Reset the inventory of time slots that already exist. */
    overwrite?: boolean;
}

export interface BulkDatesResult {
    dates_total: number;
    dates_created: number;
    times_created: number;
    times_updated: number;
    times_skipped: number;
}

/** Create a range of dates, the same start times on each, and their ticket inventory. */
export const bulkCreateTourDates = (token: string, tourId: number | string, data: BulkDatesPayload) =>
    request<BulkDatesResult>(token, `/tour/plan/date/${tourId}/bulk`, "POST", data);

/** Homepage hero and CTA background images ("" = the website's built-in default). */
export interface SiteImages {
    hero_image: string;
    cta_image: string;
}

export const getSiteImages = (token: string) =>
    request<SiteImages>(token, "/settings/site-images", "GET");

export const updateSiteImages = (token: string, data: Partial<SiteImages>) =>
    request<SiteImages>(token, "/settings/site-images", "PUT", data);

/** Upload an image for the hero or CTA section; returns its path to save. */
export const uploadSiteImage = async (token: string, file: File): Promise<{ file: string }> => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`${API_BASE_URL}/settings/site-images/upload`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
        body: formData,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw data;
    return data as { file: string };
};
