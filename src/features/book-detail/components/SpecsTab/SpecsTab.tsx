import { Text, View, XStack } from 'tamagui';
import type { AuthorRole, BookDetail, Variant } from '@/types/bookDetail.types';
import { FORMAT_LABELS, languageLabel } from '@/features/catalogue/catalogueLabels';
import { ROLE_LABELS, formatFileSize, isDigital } from '../../bookDetailLabels';

type Row = [label: string, value: string | number | null];

interface SpecsTabProps {
  book: BookDetail;
  variant: Variant;
}

/** Details of the selected edition; rows without data are left out. */
export default function SpecsTab({ book, variant }: SpecsTabProps) {
  const digital = isDigital(variant);
  const namesWithRole = (role: AuthorRole) =>
    book.contributors.filter((c) => c.role === role).map((c) => c.name).join(', ');

  const rows: Row[] = [
    ['Format', FORMAT_LABELS[variant.formatType]],
    ['SKU', variant.sku],
    ['ISBN', variant.isbn],
    ['Publisher', variant.publisherName],
    ['Publication year', variant.publicationYear],
    ['Language', languageLabel(book.language)],
    ['Category', book.breadcrumb.map((c) => c.name).join(' › ')],
    [ROLE_LABELS.TRANSLATOR, namesWithRole('TRANSLATOR')],
    [ROLE_LABELS.ILLUSTRATOR, namesWithRole('ILLUSTRATOR')],
    [ROLE_LABELS.EDITOR, namesWithRole('EDITOR')],
    ['Pages', variant.pageCount],
  ];
  if (digital) {
    rows.push(
      ['File format', variant.fileFormat],
      ['File size', variant.fileSizeBytes ? formatFileSize(variant.fileSizeBytes) : null],
      ['DRM protected', variant.drmProtected === null ? null : variant.drmProtected ? 'Yes' : 'No'],
    );
  } else {
    rows.push(['Weight', variant.weightGrams ? `${variant.weightGrams} g` : null]);
  }

  return (
    <View>
      {rows
        .filter(([, value]) => value !== null && value !== '')
        .map(([label, value]) => (
          <XStack key={label} gap={12} borderBottomWidth={1} borderBottomColor="charcoal10" py={10}>
            <Text w={120} fontSize={14} color="charcoal60" text="left">
              {label}
            </Text>
            <Text flex={1} fontSize={14} color="charcoal" text="left">
              {value}
            </Text>
          </XStack>
        ))}
    </View>
  );
}
