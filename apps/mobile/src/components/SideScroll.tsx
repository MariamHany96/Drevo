import { useRef, type ComponentRef } from 'react';
import { ScrollView, type ViewStyle } from 'react-native';
import type { SideScrollProps } from '../core/types/components';
import { useDirection } from '../hooks/useDirection';

/** A row that scrolls sideways. In Arabic it begins at the right, where the first item is. */
export function SideScroll({ children, gap = 6 }: SideScrollProps) {
  const { isRtl, row } = useDirection();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => { if (isRtl) ref.current?.scrollToEnd({ animated: false }); }} contentContainerStyle={[row, { alignItems: 'center', gap } as ViewStyle]}>
      {children}
    </ScrollView>
  );
}
