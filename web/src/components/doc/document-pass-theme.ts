import {
  Baby,
  BookOpen,
  CarFront,
  FileText,
  Fingerprint,
  Globe,
  Landmark,
  ShoppingBasket,
  Vote,
  type LucideIcon,
} from 'lucide-react';

import { isDocumentTypeCode } from '@/constants/document/types';
import { DocumentTypeCode } from '@/models/document';

const DOCUMENT_PASS_THEMES: Record<
  DocumentTypeCode,
  { header: string; body: string; accent: string; icon: LucideIcon }
> = {
  [DocumentTypeCode.AADHAAR]: {
    header: 'from-orange-700 to-red-900',
    body: 'bg-orange-50 dark:bg-stone-950',
    accent: 'from-orange-500 via-white to-green-600',
    icon: Fingerprint,
  },
  [DocumentTypeCode.PAN]: {
    header: 'from-blue-700 to-blue-950',
    body: 'bg-blue-50 dark:bg-slate-950',
    accent: 'from-sky-300 via-blue-400 to-blue-700',
    icon: Landmark,
  },
  [DocumentTypeCode.VOTER]: {
    header: 'from-violet-700 to-purple-950',
    body: 'bg-violet-50 dark:bg-slate-950',
    accent: 'from-orange-400 via-white to-green-500',
    icon: Vote,
  },
  [DocumentTypeCode.DRIVING_LICENSE]: {
    header: 'from-cyan-700 to-teal-950',
    body: 'bg-cyan-50 dark:bg-slate-950',
    accent: 'from-cyan-300 to-teal-600',
    icon: CarFront,
  },
  [DocumentTypeCode.RATION]: {
    header: 'from-lime-700 to-green-950',
    body: 'bg-lime-50 dark:bg-stone-950',
    accent: 'from-lime-300 to-green-600',
    icon: ShoppingBasket,
  },
  [DocumentTypeCode.PASSPORT]: {
    header: 'from-indigo-900 to-slate-950',
    body: 'bg-slate-950',
    accent: 'from-amber-700 via-amber-200 to-amber-700',
    icon: Globe,
  },
  [DocumentTypeCode.BIRTH_CERTIFICATE]: {
    header: 'from-rose-700 to-pink-950',
    body: 'bg-rose-50 dark:bg-stone-950',
    accent: 'from-rose-300 to-pink-600',
    icon: Baby,
  },
  [DocumentTypeCode.VEHICLE_RC]: {
    header: 'from-amber-700 to-orange-950',
    body: 'bg-amber-50 dark:bg-stone-950',
    accent: 'from-amber-300 to-orange-600',
    icon: CarFront,
  },
  [DocumentTypeCode.PASSBOOK]: {
    header: 'from-emerald-700 to-emerald-950',
    body: 'bg-emerald-50 dark:bg-slate-950',
    accent: 'from-emerald-300 to-teal-600',
    icon: BookOpen,
  },
  [DocumentTypeCode.OTHERS]: {
    header: 'from-slate-700 to-slate-950',
    body: 'bg-slate-50 dark:bg-slate-950',
    accent: 'from-slate-300 to-slate-600',
    icon: FileText,
  },
};

export function getDocumentPassTheme(documentType: string) {
  return DOCUMENT_PASS_THEMES[
    isDocumentTypeCode(documentType) ? documentType : DocumentTypeCode.OTHERS
  ];
}
