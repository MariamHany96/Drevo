import type { SideScrollProps } from '@core/types/components';

/** A row that scrolls sideways. The browser begins it at the right in Arabic by itself. */
export const SideScroll = ({ children, gap = 6 }: SideScrollProps) => <div className="flex items-center overflow-x-auto no-scrollbar" style={{ gap }}>{children}</div>;
