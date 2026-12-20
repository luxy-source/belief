import {
  Camera,
  Code2,
  Disc3,
  Globe,
  Linkedin,
  Mail,
  MessageCircle,
  Play,
  Share2,
  Video,
} from 'lucide-react';
import type { SocialPlatform } from '../types/site';

export function SocialPlatformIcon({
  platform,
  className = 'w-5 h-5',
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case 'instagram':
      return <Camera className={className} aria-hidden="true" />;
    case 'spotify':
      return <Disc3 className={className} aria-hidden="true" />;
    case 'tiktok':
      return <Play className={className} aria-hidden="true" />;
    case 'youtube':
      return <Video className={className} aria-hidden="true" />;
    case 'x':
      return <Share2 className={className} aria-hidden="true" />;
    case 'github':
      return <Code2 className={className} aria-hidden="true" />;
    case 'linkedin':
      return <Linkedin className={className} aria-hidden="true" />;
    case 'email':
      return <Mail className={className} aria-hidden="true" />;
    case 'discord':
      return <MessageCircle className={className} aria-hidden="true" />;
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}

export const SOCIAL_PLATFORM_OPTIONS: { value: SocialPlatform; label: string }[] = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'spotify', label: 'Spotify' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'x', label: 'X / Twitter' },
  { value: 'github', label: 'GitHub' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'email', label: 'Email' },
  { value: 'discord', label: 'Discord' },
  { value: 'website', label: 'Website Lainnya' },
];
