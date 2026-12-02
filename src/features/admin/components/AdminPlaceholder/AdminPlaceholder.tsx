import { Text } from 'react-native';
import { Construction } from 'lucide-react-native';
import { AdminScreen } from '@/features/admin/components/AdminUi/AdminUi';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import { colors } from '@/styles/colors';

/** Temporary body of an admin page that is not ported yet. Replace the page file's content; delete usages as pages land. */
export default function AdminPlaceholder({ name }: { name: string }) {
  return (
    <AdminScreen>
      <EmptyState icon={Construction} title={name} text="This admin screen has not been ported to mobile yet." />
      <Text style={{ textAlign: 'center', fontSize: 12, color: colors.charcoal50 }}>Placeholder</Text>
    </AdminScreen>
  );
}
