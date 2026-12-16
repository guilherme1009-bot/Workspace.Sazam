export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  language: string;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  status: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  content: string;
  folder: string;
  favorite: boolean;
  deleted: boolean;
  word_count: number;
  last_edited_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  user_id: string;
  title: string;
  content: string;
  word_count: number;
  created_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  content: string;
  pinned: boolean;
  category: string;
  tags: string[];
  favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  description: string;
  status: string;
  priority: string;
  due_date: string | null;
  assignee: string;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  user_id: string;
  conversation_id: string;
  role: string;
  content: string;
  created_at: string;
}

export interface FileItem {
  id: string;
  user_id: string;
  project_id: string | null;
  name: string;
  type: string;
  size: number;
  url: string;
  folder: string;
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  created_at: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  item_type: string;
  item_id: string;
  created_at: string;
}

export interface Settings {
  id: string;
  user_id: string;
  language: string;
  theme: string;
  notifications: boolean;
  privacy: Record<string, unknown>;
  ai_model: string;
  shortcuts: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Spreadsheet {
  id: string;
  user_id: string;
  name: string;
  data: CellData[][];
  created_at: string;
  updated_at: string;
}

export type CellValue = string | number | null;

export interface CellData {
  v: CellValue;
}

export type SlideLayout = "title" | "title-body" | "title-bullets" | "title-image";

export interface Slide {
  id: string;
  layout: SlideLayout;
  title: string;
  body: string;
  image: string | null;
}

export interface PresentationData {
  theme: string;
  template: string;
  slides: Slide[];
}

export interface Presentation {
  id: string;
  user_id: string;
  name: string;
  data: PresentationData;
  created_at: string;
  updated_at: string;
}
