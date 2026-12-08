/**
 * Frozen cross-worker TypeScript contract for Academic Homepage structured data (`src/data/*.yaml`).
 * Phase 2A Bootstrap — read-only during Phase 2B parallel build.
 *
 * Worker C (`academic-home-builder`) MUST implement and export all functions described in
 * `AcademicLoaderContract` from `src/lib/academic/loader.ts`.
 */

import type { QuickNavLink, ThemeMode } from "./shell.ts";

export type SocialIconKey =
  | "scholar"
  | "github"
  | "arxiv"
  | "orcid"
  | "twitter"
  | "zhihu"
  | "email"
  | "rss"
  | "cv"
  | "website";

export interface SocialLink {
  label: string;
  icon: SocialIconKey;
  url: string;
  external?: boolean;
}

export interface FriendLink {
  name: string;
  url: string;
  description?: string;
}

export interface FooterLink {
  label: string;
  url: string;
  external?: boolean;
}

export interface NavigationData {
  siteTitle: string;
  siteSubtitle?: string;
  titleSuffix: string;
  baseUrl: string;
  locale: string;
  defaultTheme: ThemeMode;
  quickLinks: QuickNavLink[];
  footerCredit?: string;
  footerLinks: FooterLink[];
  friendLinks: FriendLink[];
}

export interface ContactNote {
  label: string;
  value: string;
  href?: string;
}

export interface ProfileData {
  name: string;
  nameNative?: string;
  handle?: string;
  role: string;
  affiliation: string;
  affiliationUrl?: string;
  location?: string;
  avatar?: string;
  avatarAlt?: string;
  bannerSubtitle?: string;
  emailUser: string;
  emailDomain: string;
  cvUrl?: string;
  tagline: string;
  bioParagraphs: string[];
  socials: SocialLink[];
  contactNotes?: ContactNote[];
}

export interface ResearchInterest {
  id: string;
  title: string;
  summary: string;
  keywords: string[];
  relatedTag?: string;
  relatedFolder?: string;
}

export interface ResearchData {
  intro?: string;
  interests: ResearchInterest[];
}

export type VenueType =
  | "conference"
  | "journal"
  | "preprint"
  | "workshop"
  | "thesis";

export interface PublicationAuthor {
  name: string;
  url?: string;
  isSelf?: boolean;
  isEqualContrib?: boolean;
  isCorresponding?: boolean;
}

export interface PublicationLinks {
  pdf?: string;
  arxiv?: string;
  code?: string;
  project?: string;
  slides?: string;
  poster?: string;
  video?: string;
  demo?: string;
  /** Internal link to a personal reading/explanation note (e.g. "/notes/llm-rl/score-centering"). */
  noteSlug?: string;
}

export interface Publication {
  id: string;
  title: string;
  authors: PublicationAuthor[];
  venue: string;
  venueShort: string;
  venueType: VenueType;
  year: number;
  month?: number;
  selected: boolean;
  award?: string;
  tldr?: string;
  abstract?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
  tags: string[];
  links: PublicationLinks;
  bibtex: string;
}

export interface PublicationsData {
  intro?: string;
  publications: Publication[];
}

export type NewsCategory =
  | "paper"
  | "talk"
  | "award"
  | "position"
  | "release"
  | "misc";

export interface NewsItem {
  /** YYYY-MM or YYYY-MM-DD */
  date: string;
  category: NewsCategory;
  highlight?: boolean;
  /** Supports inline Markdown emphasis & links (`[label](url)`). */
  content: string;
}

export interface NewsData {
  items: NewsItem[];
}

export interface EducationItem {
  institution: string;
  institutionUrl?: string;
  degree: string;
  period: string;
  location?: string;
  advisor?: string;
  advisorUrl?: string;
  highlights?: string[];
}

export interface ExperienceItem {
  organization: string;
  organizationUrl?: string;
  role: string;
  team?: string;
  advisor?: string;
  period: string;
  location?: string;
  summary: string;
  highlights?: string[];
}

export interface AwardItem {
  year: string;
  title: string;
  issuer?: string;
  note?: string;
}

export interface ServiceItem {
  role: string;
  venues: string[];
}

export interface TeachingItem {
  period: string;
  course: string;
  role: string;
  institution?: string;
}

export interface ExperienceData {
  education: EducationItem[];
  experience: ExperienceItem[];
  awards: AwardItem[];
  service: ServiceItem[];
  teaching?: TeachingItem[];
}

/**
 * Required exports from `src/lib/academic/loader.ts` (implemented by Worker C, consumed by Workers A & B).
 */
export interface AcademicLoaderContract {
  getNavigationData(): NavigationData;
  getProfileData(): ProfileData;
  getResearchData(): ResearchData;
  getPublicationsData(): PublicationsData;
  getNewsData(): NewsData;
  getExperienceData(): ExperienceData;
}
