import { apiFetch } from "./api";
export type FeedbackRecord={id:string;revision:number;event_date:string;active:boolean;session_id:string;request_state:string;request_opt_in:boolean;allow_testimonial:boolean;allow_names:boolean;allow_photos:boolean;channels:string[];display_name:string;feedback:string;rating:number|null;testimonial:string;testimonial_approved:boolean;consent_at:string|null};
export type ReviewNote={id:string;rating:number;review_text:string;review_url:string;reviewed_at:string|null;created_at:string;source:"vendor_recorded"};
export type FeedbackSettings={review_url:string;delay_days:number;enabled:boolean;consent_enabled:boolean;private_feedback_enabled:boolean;testimonials_enabled:boolean;review_tracking_enabled:boolean};
export type FeedbackDashboard={settings:FeedbackSettings;items:FeedbackRecord[];eligible:{session_id:string;created_at:string}[];reviews:ReviewNote[];google_connected:boolean};
export const feedbackBase="/api/wedding/vendor/portal/feedback";
export const feedbackDashboard=(slug:string)=>apiFetch<FeedbackDashboard>(`${feedbackBase}?vendor_slug=${encodeURIComponent(slug)}`);
export function reviewReplyTemplate(rating:number):string{return rating<=3?"Thank you for sharing your experience. I am sorry to hear that some aspects did not meet your expectations. Please contact us directly so we can listen and discuss your concerns privately.":"Thank you for taking the time to share your experience. It was a pleasure to be part of your wedding, and we appreciate your feedback.";}
export function testimonialExportText(value:{quote:string;attribution:string;channels:string[];notice:string}):string{return `${value.quote}\n— ${value.attribution}\n\nApproved channels: ${value.channels.join(", ")}\n${value.notice}`;}
