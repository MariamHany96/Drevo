/**
 * The props of the shared components. The web and the mobile app each have their own version of every component,
 * and both must accept exactly these props.
 */
import type { ReactNode } from 'react';
import type { ColorName, FontSizeName, FontWeightName, RadiusName } from '../utils/designTokens';

export type IconName =
  | 'activity' | 'alertCircle' | 'alertOctagon' | 'alertTriangle' | 'arrowBack' | 'arrowDownLeft' | 'arrowForward' | 'arrowUpRight' | 'award' | 'barChart3' | 'battery'
  | 'bell' | 'bellRing' | 'bookOpen' | 'briefcase' | 'building' | 'building2' | 'calendar' | 'calendarCheck' | 'calendarDays' | 'car' | 'carFront'
  | 'check' | 'checkCheck' | 'checkCircle' | 'checkCircle2' | 'chevronBack' | 'chevronDown' | 'chevronForward' | 'chevronUp' | 'clipboardCheck'
  | 'clipboardPaste' | 'clock' | 'close' | 'compass' | 'copy' | 'cpu' | 'creditCard' | 'crosshair' | 'disc' | 'dollarSign' | 'download' | 'edit2'
  | 'edit3' | 'externalLink' | 'eye' | 'eyeOff' | 'fileCheck' | 'fileDown' | 'fileSpreadsheet' | 'fileText' | 'film' | 'flag' | 'fuel' | 'gauge'
  | 'globe' | 'graduationCap' | 'heart' | 'helpCircle' | 'home' | 'image' | 'inbox' | 'info' | 'keyRound' | 'layers' | 'lightbulb' | 'link'
  | 'loader2' | 'lock' | 'logOut' | 'mail' | 'map' | 'mapPin' | 'messageCircle' | 'messageSquare' | 'minus' | 'moon' | 'navigation' | 'package'
  | 'pause' | 'pauseCircle' | 'percent' | 'phone' | 'phoneCall' | 'pieChart' | 'play' | 'playCircle' | 'plus' | 'plusCircle' | 'plusSquare' | 'power'
  | 'presentation' | 'qrCode' | 'radio' | 'receipt' | 'receiptText' | 'refreshCw' | 'repeat' | 'rotateCcw' | 'save' | 'scale' | 'scanEye' | 'scanFace'
  | 'search' | 'send' | 'settings2' | 'share' | 'share2' | 'shieldAlert' | 'shieldCheck' | 'slidersHorizontal' | 'smartphone' | 'sparkles' | 'star'
  | 'sun' | 'sunset' | 'target' | 'thumbsUp' | 'trash2' | 'trendingUp' | 'truck' | 'upload' | 'user' | 'userCheck' | 'userCircle2' | 'userPlus'
  | 'users' | 'volume2' | 'volumeX' | 'wallet' | 'wifiOff' | 'wrench' | 'xCircle' | 'zap';
export type IconSize = 'tiny' | 'small' | 'medium' | 'large' | 'xlarge' | 'huge';
/** Only these turn around in Arabic. */
export const DIRECTIONAL_ICONS: ReadonlySet<IconName> = new Set<IconName>(['arrowBack', 'arrowForward', 'chevronBack', 'chevronForward']);
export const ICON_SIZES: Record<IconSize, number> = { tiny: 12, small: 14, medium: 16, large: 18, xlarge: 20, huge: 24 };

interface Testable { testId?: string }
export interface IconProps {
  name: IconName;
  /** A number is for the rarer sizes that have no name. */
  size?: IconSize | number;
  /** Left out, the icon takes the colour of the text around it (web) or the main text colour (mobile). */
  color?: ColorName;
  strokeWidth?: number;
  /** Turns around in Arabic, for a drawing that does not always do so. */
  turns?: boolean;
  /** Read aloud by screen readers. Without it the icon counts as decoration. */
  label?: string;
}
export interface AppTextProps extends Testable {
  text: ReactNode;
  size?: FontSizeName;
  weight?: FontWeightName;
  color?: ColorName;
  align?: 'start' | 'center' | 'end';
  numberOfLines?: number;
  /** For the places where a size has another line height than usual. */
  lineHeight?: number;
  /** Lets the background show through, from 0 to 100. Only for words on dark or coloured surfaces. */
  opacity?: number;
  /** `wide` for small tags in capitals. `widest` for a code to read out. `normal` for a big title that is not drawn tighter, as big titles usually are. */
  tracking?: 'normal' | 'wide' | 'widest';
  /** `content` lets the words decide, for names, numbers and phone numbers that may not be in the language of the screen. `ltr` is for a phone number on a line of its own. */
  direction?: 'language' | 'content' | 'ltr';
  /** Letters of equal width, for numbers. */
  mono?: boolean;
  /** Marks a heading for screen readers, and picks h1 to h4 on the web. */
  headingLevel?: 1 | 2 | 3 | 4;
}
export interface TitleProps { title: string; subTitle?: string }

export type ButtonVariant = 'primary'
  /** Grey on the web and light blue on mobile, as before. `muted` is grey on both. */
  | 'secondary' | 'muted'
  /** Very light, for small extras such as the language on a white page. */
  | 'quiet' | 'outline' | 'text' | 'danger' | 'success' | 'dark'
  /** On the coloured headers. */
  | 'glass' | 'glassSoft'
  /** The yellow button on dark notices. */
  | 'accent'
  /** White with red words, inside error messages. */
  | 'dangerOutline'
  /** White with a red edge, for opening something dangerous. */
  | 'dangerQuiet'
  /** White with grey words that turn red under the mouse, for clearing a list. */
  | 'clear'
  /** Light blue with blue words, for a small extra action. */
  | 'soft'
  /** A long code that is copied with a press, always small. Use it with `endIcon`. */
  | 'code';
export type ButtonSize = 'xsmall' | 'small' | 'medium' | 'large';
export interface ButtonProps extends Testable {
  text: string;
  onPress?: () => void;
  size?: ButtonSize;
  variant?: ButtonVariant;
  startIcon?: IconName;
  endIcon?: IconName;
  iconSize?: IconSize | number;
  iconColor?: ColorName;
  /** Shows a spinner in the button. Send the request with `loader: false`, so the global loader stays away. */
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  /** Kept from the old screens until the design is unified. */
  height?: number;
  radius?: RadiusName;
  textSize?: FontSizeName;
  textWeight?: FontWeightName;
  /** Turns the icon while something runs. Web only. */
  iconSpins?: boolean;
  paddingX?: number;
  glow?: boolean;
  /** How visible the button stays while it is off, from 0 to 100. */
  disabledOpacity?: number;
  /** `raised` is the usual button of the signed-in screens: a soft shadow, and grey while a filled one is off. `payment` is for the payment window. Kept until the design is unified. */
  look?: 'raised' | 'payment';
  /** Opens a page outside the app instead. */
  url?: string;
  /** Words under the mouse. Web only. */
  tooltip?: string;
  /** Sends the form around it, also with the Enter key. Web only. */
  submits?: boolean;
}
export interface IconButtonProps extends Testable {
  icon: IconName;
  accessibilityLabel: string;
  onPress?: () => void;
  size?: 28 | 32 | 36 | 40 | 44;
  iconSize?: IconSize | number;
  /** `bordered` is `outline` with a stronger grey under the mouse. `onColor` is for the coloured headers, without an edge. `canvas` is light grey with an edge, `blue` only a blue drawing. */
  variant?: 'canvas' | 'blue' | 'primary' | 'muted' | 'outline' | 'bordered' | 'glass' | 'onColor' | 'plain';
  iconColor?: ColorName;
  /** Turns the icon while something runs. Web only. */
  iconSpins?: boolean;
  /** Turns the drawing around in Arabic. */
  iconTurns?: boolean;
  /** Shows the label under the mouse. Web only. */
  tooltip?: boolean;
  /** Sends the form around it, also with the Enter key. Web only. */
  submits?: boolean;
  radius?: RadiusName;
  disabled?: boolean;
}
export interface LinkProps extends Testable {
  text: string;
  onPress?: () => void;
  /** Opens a page outside the app instead. */
  url?: string;
  size?: FontSizeName;
  weight?: FontWeightName;
  color?: 'cobalt' | 'inkMuted' | 'white';
  startIcon?: IconName;
  iconSize?: IconSize | number;
  underline?: boolean;
  /** Room around the words, which can also be pressed. */
  paddingX?: number;
  paddingY?: number;
  lineHeight?: number;
}

export interface FormFieldProps { label?: string; error?: string | null; hint?: string; children: ReactNode; /** The id of the input, on the web. */ inputId?: string; labelSize?: FontSizeName; labelWeight?: FontWeightName; labelLineHeight?: number; hintSize?: FontSizeName; hintWeight?: FontWeightName; hintLineHeight?: number; /** The space under the label. */ labelGap?: number; /** On the other side of the label, such as a counter. */ labelEnd?: ReactNode; /** Good news about what was typed. */ success?: string | null }
export interface TextInputProps extends Testable {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  error?: string | null;
  hint?: string;
  startIcon?: IconName;
  multiline?: boolean;
  disabled?: boolean;
  /** `ltr` for numbers, links and codes, in both languages. */
  direction?: 'auto' | 'ltr';
  keyboard?: 'text' | 'number' | 'phone' | 'email' | 'url';
  maxLength?: number;
  /** Drops everything that is not a digit, and turns Arabic digits into Latin ones. */
  digitsOnly?: boolean;
  /** A number with arrows on the web, between these two. */
  range?: { min: number; max: number };
  /** Letters of equal width, for numbers and codes. Web only. */
  mono?: boolean;
  labelSize?: FontSizeName;
  labelEnd?: ReactNode;
  success?: string | null;
  /** The browser asks for it before the form is sent. Web only. */
  required?: boolean;
  /** These forms draw their fields a little differently from the rest. Kept until the design is unified. */
  look?: 'student' | 'coach' | 'profile' | 'report' | 'chat' | 'payment';
  /** The send key of the phone's keyboard. Mobile only: on the web the form does this. */
  onSubmit?: () => void;
}
export interface PasswordInputProps extends Omit<TextInputProps, 'multiline' | 'startIcon' | 'keyboard' | 'direction' | 'digitsOnly' | 'range' | 'mono' | 'look' | 'labelEnd' | 'success' | 'labelSize'> { isNew?: boolean }
export interface PhoneInputProps extends Testable { value: string; onChange: (digits: string) => void; label?: string; error?: string | null; /** Rounder, as in registration. */ look?: 'registration' }
export interface OTPInputProps extends Testable { value: string[]; onChange: (digits: string[]) => void; error?: boolean; size?: 'medium' | 'large' }
export interface SearchBarProps extends Testable { value: string; onChange: (value: string) => void; placeholder: string; onClear?: () => void }
export interface CheckboxProps extends Testable { checked: boolean; onChange: (checked: boolean) => void; label: string; disabled?: boolean }
export interface SwitchProps extends Testable { value: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean; /** `large` is drawn the same on every phone. */ size?: 'medium' | 'large' }
export interface SelectOption { value: string; text: string }
export interface SelectProps extends Testable { value: string; options: SelectOption[]; onChange: (value: string) => void; label?: string; error?: string | null; disabled?: boolean }

export interface LoaderProps { size?: 'small' | 'medium' | 'large'; color?: ColorName; label?: string }
export interface SkeletonProps { rows?: number; height?: number }
export interface EmptyStateProps { icon: IconName; title: string; description?: string; actionText?: string; onAction?: () => void; /** `page` fills an empty page, without a frame. `plain` is smaller, in the middle of the space it gets. `framed` has a full line around it on mobile. */ look?: 'page' | 'plain' | 'framed' }
export interface ErrorStateProps extends Testable { message: string; onRetry?: () => void; children?: ReactNode; /** `line` and `centred` are one line, centred on the icon. `banner` is the smaller one inside windows, `compact` the smallest, in words only. `payment` is for the payment window. */ look?: 'line' | 'centred' | 'banner' | 'compact' | 'payment'; hideIcon?: boolean; lineHeight?: number; textSize?: FontSizeName }
/** An error in words only, under the thing it is about. */
export interface ErrorTextProps { text: string; size?: FontSizeName; weight?: FontWeightName }
export interface ToastProps { text: string | null }
/** Good news in a strip across a window. */
export interface SuccessStripProps extends Testable { text: string }
export interface AlertProps { isOpen: boolean; title: string; message: string; confirmText: string; onConfirm: () => void; cancelText?: string; onCancel: () => void; danger?: boolean }
export interface ModalProps extends Testable { isOpen: boolean; onClose: () => void; title: string; subtitle?: string; /** Beside the title. Web only. */ icon?: IconName; iconSize?: IconSize | number; /** On large screens. Web only. */ width?: 'small' | 'medium' | 'large'; /** Before the close button. Mobile only. */ headerEnd?: ReactNode; footer?: ReactNode; children: ReactNode }

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'
  /** Grey, and the brighter green of money that was paid out. */
  | 'muted' | 'settled';
export interface CardProps extends Testable { children: ReactNode; padding?: 'none' | 'small' | 'medium' | 'large'; tone?: Tone; onPress?: () => void; accessibilityLabel?: string; /** Smaller corners and less room on mobile, for three next to each other. */ look?: 'compact' }
export interface BadgeProps { text: string; /** `glass` is a small one on the coloured headers, `waiting` a round one for something not finished. `mutedStrong` has a darker edge. */ tone?: Tone | 'glass' | 'waiting' | 'mutedStrong'; icon?: IconName; size?: 'small' | 'medium' }
export interface ChipProps extends Testable { text: string; selected?: boolean; icon?: IconName; iconColor?: ColorName; onPress: () => void; disabled?: boolean; size?: 'small' | 'medium' | 'large'; /** `half` is one of two next to each other, `pill` is one of many. `suggestion` does something at once and is never selected, in `small` and `medium`. `filter` is one of a few that choose what a list shows. */ look?: 'half' | 'pill' | 'suggestion' | 'filter' }
export interface ListItemProps extends Testable {
  title: string;
  subtitle?: ReactNode;
  icon?: IconName;
  /** On the other side. Rows that can be pressed show an arrow there, `null` leaves it out. */
  end?: ReactNode;
  onPress?: () => void;
  /** Opens a page outside the app instead. */
  url?: string;
  /** `large` puts the icon on a coloured tile. */
  size?: 'small' | 'medium' | 'large';
  tone?: 'neutral' | 'danger';
  numberOfLines?: number;
  /** For a row that opens something under it. */
  isExpanded?: boolean;
}
/** Items next to each other that scroll sideways, from the first one in both languages. */
export interface SideScrollProps { children: ReactNode; gap?: number }
/** Rows in one frame with a line between them. */
export interface ListGroupProps { children: ReactNode }
/** A small round number, such as unread messages. Nothing at zero. */
export interface CountBadgeProps { count: number }
export interface AppImageProps { source: unknown; /** Empty for decoration. */ label: string; width?: number; height?: number; radius?: RadiusName; fit?: 'cover' | 'contain' }
export interface HeaderProps { title: string; subtitle?: string; onBack?: () => void; end?: ReactNode }
export interface TabItem<T extends string = string> { value: T; text: string; icon?: IconName }
export interface TabsProps<T extends string = string> { tabs: TabItem<T>[]; activeTab: T; onChange: (tab: T) => void; label: string }
export interface ScreenContainerProps { children: ReactNode; background?: 'canvas' | 'white'; entrance?: 'push' | 'fade' | 'none'; /** Exactly as high as the window, so the middle scrolls and the ends stay. */ fitWindow?: boolean; testId?: string }
export interface TermsAndConditionsProps { termsUrl?: string; privacyUrl?: string }
