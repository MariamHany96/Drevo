import { AppText, Avatar } from '@components/index';

export const PersonCard = ({ name, phone, isVerified }: { name: string; phone: string; isVerified?: boolean }) => (
  <div className="p-4 rounded-card bg-canvas border border-border flex items-center gap-3">
    <Avatar name={name} size="md" verified={isVerified} />
    <div className="min-w-0">
      <AppText text={name} size="bodyLarge" weight="extrabold" color="ink" numberOfLines={1} />
      <AppText text={phone} size="caption" weight="regular" color="inkMuted" lineHeight={22} direction="ltr" mono />
    </div>
  </div>
);
