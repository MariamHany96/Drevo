# Drevo design inventory (Phase 0)

Counted by a script from the `.tsx` files, not estimated. Read with these limits in mind:

- The lesson illustrations (`TheoryVideoStage`, `TrafficSignGraphic`) are left out of the style counts, and included in the per-file counts.
- Web counts are Tailwind classes. Mobile counts are `StyleSheet` and inline style values, with `DREVO_COLORS` names resolved to their hex value.
- `-` means the value is not set on that element, so it is inherited or decided by its content.
- For web buttons with conditional classes, every class that can apply is counted. The button tables are therefore good for spotting variants, not exact to the last use.
- A mobile style used by several elements is counted once in the text tables.

## Web

### Elements (39 distinct)

| Value | Uses |
| --- | --- |
| `button` | 679 |
| `label` | 175 |
| `input` | 146 |
| `h4` | 85 |
| `h3` | 78 |
| `input:text` | 78 |
| `h2` | 57 |
| `Button` | 53 |
| `img` | 53 |
| `Avatar` | 36 |
| `select` | 31 |
| `h1` | 30 |
| `input:number` | 29 |
| `Card` | 29 |
| `a` | 25 |
| `svg` | 21 |
| `EmptyState` | 19 |
| `Modal` | 17 |
| `ErrorBanner` | 15 |
| `textarea` | 14 |
| `DrevoLogo` | 14 |
| `TextInput` | 11 |
| `SkeletonList` | 10 |
| `table` | 9 |
| `input:tel` | 9 |
| `MapComponent` | 9 |
| `input:checkbox` | 6 |
| `input:range` | 4 |
| `input:dynamic` | 4 |
| `input:email` | 3 |
| `input:text(default)` | 3 |
| `input:file` | 3 |
| `input:time` | 2 |
| `input:date` | 2 |
| `input:password` | 1 |
| `input:radio` | 1 |
| `video` | 1 |
| `input:search` | 1 |
| `iframe` | 1 |

### Font sizes (27 distinct)

| Value | Uses |
| --- | --- |
| `text-xs` | 855 |
| `text-[11px]` | 551 |
| `text-[10px]` | 278 |
| `text-sm` | 171 |
| `text-[13px]` | 166 |
| `text-[14px]` | 124 |
| `text-[15px]` | 113 |
| `text-[12px]` | 102 |
| `text-[16px]` | 73 |
| `text-base` | 51 |
| `text-lg` | 30 |
| `text-2xl` | 30 |
| `text-[17px]` | 25 |
| `text-[22px]` | 21 |
| `text-xl` | 18 |
| `text-[28px]` | 15 |
| `text-[20px]` | 13 |
| `text-[18px]` | 10 |
| `text-[9px]` | 9 |
| `text-3xl` | 7 |
| `text-[19px]` | 3 |
| `text-[21px]` | 2 |
| `text-4xl` | 1 |
| `text-[30px]` | 1 |
| `text-[40px]` | 1 |
| `text-[26px]` | 1 |
| `text-[32px]` | 1 |

### Font weights (6 distinct)

| Value | Uses |
| --- | --- |
| `font-bold` | 1324 |
| `font-extrabold` | 408 |
| `font-semibold` | 358 |
| `font-medium` | 231 |
| `font-black` | 77 |
| `font-normal` | 10 |

### Line heights (21 distinct)

| Value | Uses |
| --- | --- |
| `leading-[20px]` | 69 |
| `leading-relaxed` | 66 |
| `leading-snug` | 61 |
| `leading-[22px]` | 56 |
| `leading-[18px]` | 43 |
| `leading-[24px]` | 32 |
| `leading-tight` | 18 |
| `leading-[28px]` | 15 |
| `leading-[34px]` | 15 |
| `leading-[16px]` | 10 |
| `leading-[26px]` | 9 |
| `leading-[17px]` | 8 |
| `leading-[19px]` | 6 |
| `leading-none` | 5 |
| `leading-[21px]` | 4 |
| `leading-[14px]` | 1 |
| `leading-[32px]` | 1 |
| `leading-[15px]` | 1 |
| `leading-7` | 1 |
| `leading-[38px]` | 1 |
| `leading-6` | 1 |

### Letter spacing (7 distinct)

| Value | Uses |
| --- | --- |
| `tracking-wider` | 44 |
| `tracking-tight` | 19 |
| `tracking-[-0.015em]` | 19 |
| `tracking-[-0.02em]` | 17 |
| `tracking-wide` | 4 |
| `tracking-widest` | 3 |
| `tracking-[-0.025em]` | 1 |

### Font families (2 distinct)

| Value | Uses |
| --- | --- |
| `font-mono` | 470 |
| `font-sans` | 33 |

### Text colours (73 distinct)

| Value | Uses |
| --- | --- |
| `text-[#0A1230]` | 1118 |
| `text-[#5F6582]` | 736 |
| `text-[#0044FC]` | 670 |
| `text-[#3D4466]` | 480 |
| `text-white` | 428 |
| `text-[#0B8A4E]` | 221 |
| `text-[#B42318]` | 145 |
| `text-[#7A4D00]` | 77 |
| `text-[#0B7A4B]` | 52 |
| `text-[#FFB547]` | 46 |
| `text-[#C27803]` | 29 |
| `text-[#C9CEDB]` | 24 |
| `text-[#B26A00]` | 19 |
| `text-[#9DB7FF]` | 18 |
| `text-[#64748B]` | 17 |
| `text-[#DCE4FF]` | 17 |
| `text-white/75` | 15 |
| `text-[#8A5A00]` | 12 |
| `text-white/80` | 11 |
| `text-white/70` | 11 |
| `text-[#0044FC]/85` | 11 |
| `text-white/90` | 10 |
| `text-[#5B21B6]` | 9 |
| `text-white/85` | 9 |
| `text-[#0030B8]` | 8 |
| `text-[#DC2626]` | 7 |
| `text-[#FFB020]` | 7 |
| `text-[#059669]` | 6 |
| `text-[#B45309]` | 6 |
| `text-[#858BA3]` | 5 |
| `text-[#FF4E45]` | 5 |
| `text-[#5F6582]/60` | 4 |
| `text-amber-800` | 3 |
| `text-[#6EE7B7]` | 3 |
| `text-[#4AE396]` | 3 |
| `text-[#FF3B30]` | 3 |
| `text-[#5E130C]` | 3 |
| `text-[#5F6582]/75` | 3 |
| `text-[#5CE19E]` | 3 |
| `text-white/65` | 3 |
| `text-amber-950` | 2 |
| `text-emerald-800` | 2 |
| `text-white/95` | 2 |
| `text-emerald-300` | 2 |
| `text-[#0044FC]/80` | 2 |
| `text-amber-900` | 1 |
| `text-[#FDECEA]` | 1 |
| `text-[#911C13]` | 1 |
| `text-[#065F46]` | 1 |
| `text-[#94A3B8]` | 1 |
| `text-emerald-600` | 1 |
| `text-[#7A4D00]/80` | 1 |
| `text-[#A6E2C4]` | 1 |
| `text-[#FFD1CE]` | 1 |
| `text-[#9A5B00]` | 1 |
| `text-[#DCE5FF]` | 1 |
| `text-[#8A5200]` | 1 |
| `text-[#991B1B]` | 1 |
| `text-[#B91C1C]` | 1 |
| `text-[#92400E]` | 1 |
| `text-white/60` | 1 |
| `text-[#E4E7EF]` | 1 |
| `text-[#8E94AB]` | 1 |
| `text-[#6B95FF]` | 1 |
| `text-[#4ADE80]` | 1 |
| `text-blue-800` | 1 |
| `text-orange-800` | 1 |
| `text-rose-800` | 1 |
| `text-[#FFB547]/50` | 1 |
| `text-[#0B8A4E]/75` | 1 |
| `text-[#5F6582]/55` | 1 |
| `text-[#D6E0FF]` | 1 |
| `text-[#78350F]` | 1 |

### Corner radius, all elements (25 distinct)

| Value | Uses |
| --- | --- |
| `rounded-[14px]` | 407 |
| `rounded-xl` | 238 |
| `rounded-full` | 225 |
| `rounded-[20px]` | 179 |
| `rounded-[12px]` | 165 |
| `rounded-2xl` | 143 |
| `rounded-[16px]` | 113 |
| `rounded-[10px]` | 84 |
| `rounded-lg` | 65 |
| `rounded-[24px]` | 48 |
| `rounded-[18px]` | 24 |
| `rounded-3xl` | 24 |
| `rounded-md` | 20 |
| `rounded-[8px]` | 20 |
| `rounded` | 18 |
| `rounded-[22px]` | 16 |
| `rounded-[13px]` | 6 |
| `rounded-[11px]` | 5 |
| `rounded-[6px]` | 3 |
| `rounded-[28px]` | 3 |
| `rounded-[2px]` | 3 |
| `rounded-[15px]` | 2 |
| `rounded-[9px]` | 2 |
| `rounded-[3px]` | 2 |
| `rounded-[7px]` | 2 |

### Button heights (39 distinct)

| Value | Uses |
| --- | --- |
| `-` | 154 |
| `min-h-[44px]` | 63 |
| `h-11` | 56 |
| `min-h-[42px]` | 47 |
| `min-h-[36px]` | 47 |
| `h-[52px]` | 43 |
| `min-h-[40px]` | 39 |
| `min-h-[38px]` | 39 |
| `h-9` | 27 |
| `min-h-[34px]` | 24 |
| `min-h-[52px]` | 22 |
| `min-h-[48px]` | 22 |
| `h-8` | 11 |
| `min-h-[60px]` | 11 |
| `min-h-[46px]` | 9 |
| `h-10` | 8 |
| `min-h-[68px]` | 8 |
| `h-[48px]` | 8 |
| `h-[46px]` | 5 |
| `h-[44px]` | 5 |
| `min-h-[30px]` | 4 |
| `h-7` | 3 |
| `h-6` | 3 |
| `h-14` | 2 |
| `min-h-[56px]` | 2 |
| `h-[76px]` | 2 |
| `min-h-[72px]` | 2 |
| `min-h-[54px]` | 2 |
| `h-20` | 1 |
| `h-1.5` | 1 |
| `h-[62px]` | 1 |
| `min-h-[32px]` | 1 |
| `min-h-[78px]` | 1 |
| `h-[64px]` | 1 |
| `h-[208px]` | 1 |
| `min-h-[132px]` | 1 |
| `h-13` | 1 |
| `h-36` | 1 |
| `h-[50px]` | 1 |

### Button padding (62 distinct)

| Value | Uses |
| --- | --- |
| `-` | 165 |
| `px-3 py-1.5` | 48 |
| `px-4 py-2` | 39 |
| `px-2.5 py-1` | 33 |
| `px-4` | 31 |
| `px-3.5 py-2` | 29 |
| `px-3 py-2` | 26 |
| `px-5` | 26 |
| `px-3.5 py-1.5` | 17 |
| `px-3` | 15 |
| `px-5 py-3` | 15 |
| `py-2 px-3` | 13 |
| `p-3` | 12 |
| `p-3.5` | 11 |
| `p-4` | 11 |
| `px-3.5` | 11 |
| `p-1.5` | 10 |
| `py-2.5 px-4` | 10 |
| `px-2.5 py-1.5` | 10 |
| `p-2` | 9 |
| `px-3 py-1` | 9 |
| `px-4 py-2.5` | 8 |
| `py-2.5` | 8 |
| `px-4 py-3` | 8 |
| `p-2.5` | 7 |
| `py-2` | 6 |
| `px-5 py-2` | 6 |
| `px-4 py-3.5` | 6 |
| `px-3.5 py-2.5` | 5 |
| `py-2 px-3.5` | 5 |
| `px-6 py-2.5` | 5 |
| `px-1` | 5 |
| `py-2.5 px-3` | 4 |
| `px-5 py-2.5` | 4 |
| `px-2.5` | 4 |
| `py-3 px-4` | 4 |
| `px-6` | 4 |
| `px-[14px]` | 4 |
| `px-2 py-1` | 3 |
| `py-2.5 px-3.5` | 3 |
| `px-4 py-1.5` | 2 |
| `py-3` | 2 |
| `py-2.5 px-2` | 2 |
| `px-2.5 py-2` | 2 |
| `py-2.5 px-5` | 2 |
| `p-0` | 2 |
| `px-2` | 2 |
| `px-4 py-4` | 2 |
| `px-2 py-2` | 1 |
| `py-3 px-5` | 1 |
| `px-2.5 py-2.5` | 1 |
| `py-2.5 px-6` | 1 |
| `p-1` | 1 |
| `px-0.5` | 1 |
| `py-3.5 px-2` | 1 |
| `py-1` | 1 |
| `px-2 py-1.5` | 1 |
| `py-1.5` | 1 |
| `py-2 px-4` | 1 |
| `py-1.5 px-4` | 1 |
| `px-3.5 py-3` | 1 |
| `p-0.5` | 1 |

### Button radius (19 distinct)

| Value | Uses |
| --- | --- |
| `rounded-[14px]` | 207 |
| `rounded-xl` | 109 |
| `rounded-[12px]` | 89 |
| `-` | 87 |
| `rounded-[10px]` | 42 |
| `rounded-full` | 36 |
| `rounded-lg` | 30 |
| `rounded-2xl` | 19 |
| `rounded-[20px]` | 16 |
| `rounded-[16px]` | 14 |
| `rounded-[22px]` | 9 |
| `rounded-[18px]` | 6 |
| `rounded-[8px]` | 6 |
| `rounded-[13px]` | 2 |
| `rounded-[11px]` | 2 |
| `rounded-[9px]` | 2 |
| `rounded` | 1 |
| `rounded-md` | 1 |
| `rounded-3xl` | 1 |

### Button backgrounds (66 distinct)

| Value | Uses |
| --- | --- |
| `-` | 121 |
| `bg-[#0044FC]` | 115 |
| `bg-white` | 110 |
| `bg-[#F0F2F7]` | 66 |
| `bg-[#EBF0FF] bg-white` | 46 |
| `bg-[#EBF0FF]` | 38 |
| `bg-[#F6F7FA]` | 25 |
| `bg-[#0B8A4E]` | 16 |
| `bg-[#EBF0FF] bg-[#F6F7FA]` | 14 |
| `bg-[#B42318]` | 10 |
| `bg-[#0A1230]` | 9 |
| `bg-transparent` | 9 |
| `bg-white/15` | 8 |
| `bg-[#FDECEA]` | 7 |
| `bg-white/12` | 7 |
| `bg-[#0044FC] bg-[#F6F7FA]` | 4 |
| `bg-white/14` | 4 |
| `bg-white/10` | 4 |
| `bg-[#FFB547]` | 4 |
| `bg-[#E6F6EE]` | 3 |
| `bg-[#DC2626]` | 3 |
| `bg-[#FFF4DC]` | 3 |
| `bg-[#EEF0F5] bg-[#EBF0FF] bg-white` | 3 |
| `bg-[#EBF0FF] bg-[#F0F2F7]` | 3 |
| `bg-[#0044FC] bg-white` | 2 |
| `bg-[#FEF2F2]` | 2 |
| `bg-[#0044FC] bg-[#F0F2F7]` | 2 |
| `bg-white bg-[#F0F2F7]` | 2 |
| `bg-[#F8FAFC]` | 2 |
| `bg-white/80` | 1 |
| `bg-[#E6F6EE] bg-[#F0F2F7]` | 1 |
| `bg-[#FDECEA] bg-[#0B8A4E]` | 1 |
| `bg-[#5B21B6]` | 1 |
| `bg-[#0030B8] bg-[#0044FC] bg-[#0044FC]` | 1 |
| `bg-[#5B21B6] bg-[#F3EEFF] bg-[#F3EEFF]` | 1 |
| `bg-[#B42318] bg-[#FDECEA] bg-[#FDECEA]` | 1 |
| `bg-[#0A1230] bg-[#F6F7FA]` | 1 |
| `bg-[#0B8A4E] bg-[#F0F2F7]` | 1 |
| `bg-[#ECFDF5]` | 1 |
| `bg-[#E4E7EF] bg-white` | 1 |
| `bg-[#C27803]` | 1 |
| `bg-[#F0F2F7] bg-[#0044FC]` | 1 |
| `bg-[#0A1230]/75` | 1 |
| `bg-[#FFB020]` | 1 |
| `bg-[#FFB020] bg-[#0044FC]` | 1 |
| `bg-[#0044FC] bg-white/5` | 1 |
| `bg-[#0044FC] bg-[#E4E7EF]` | 1 |
| `bg-[#EBF0FF] bg-white/75 bg-white` | 1 |
| `bg-[#E4E7EF]/70` | 1 |
| `bg-[#EBF0FF] bg-[#FFF4DC] bg-[#F6F7FA]/60 bg-[#EBF0FF] bg-white` | 1 |
| `bg-[#EBF0FF] bg-[#FFF4DC] bg-[#F0F2F7] bg-white` | 1 |
| `bg-[#E4E7EF] bg-[#0044FC]` | 1 |
| `bg-[#EBF0FF] bg-transparent` | 1 |
| `bg-[#0B8A4E] bg-[#0044FC] bg-white` | 1 |
| `bg-[#EBF0FF]/55 bg-[#E6F6EE]/50 bg-[#F6F7FA]` | 1 |
| `bg-[#E6F6EE] bg-[#EBF0FF]` | 1 |
| `bg-[#E6F6EE] bg-[#FDECEA] bg-white` | 1 |
| `bg-[#0B8A4E] bg-[#F6F7FA]` | 1 |
| `bg-[#B42318] bg-[#FDECEA]` | 1 |
| `bg-[#FFB547] bg-[#FFF4DC]` | 1 |
| `bg-[#FDECEA] bg-white` | 1 |
| `bg-white bg-[#F8FAFF]` | 1 |
| `bg-[#0B7A4B] bg-[#F0F2F7]` | 1 |
| `bg-white/95` | 1 |
| `bg-[#0A1230]/80` | 1 |
| `bg-[#0A1230]/85` | 1 |

### Whole button styles: top 40 of 406 (40 distinct)

| Height | Padding | Radius | Background | Uses |
| --- | --- | --- | --- | --- |
| `-` | `-` | `-` | `-` | 56 |
| `h-[52px]` | `px-5` | `rounded-[14px]` | `bg-[#0044FC]` | 18 |
| `h-11` | `-` | `rounded-[14px]` | `bg-white` | 18 |
| `min-h-[52px]` | `px-5 py-3` | `rounded-[14px]` | `bg-[#0044FC]` | 12 |
| `h-9` | `-` | `rounded-[12px]` | `bg-[#F0F2F7]` | 10 |
| `min-h-[60px]` | `px-4 py-3` | `-` | `-` | 8 |
| `min-h-[44px]` | `px-4 py-2` | `rounded-[14px]` | `bg-[#F0F2F7]` | 6 |
| `h-[52px]` | `-` | `rounded-[14px]` | `bg-[#0044FC]` | 6 |
| `min-h-[42px]` | `px-4 py-2` | `rounded-[14px]` | `bg-[#0044FC]` | 5 |
| `min-h-[40px]` | `px-4 py-2` | `rounded-[12px]` | `-` | 5 |
| `min-h-[44px]` | `px-5 py-2` | `rounded-[14px]` | `bg-[#0044FC]` | 5 |
| `-` | `p-4` | `rounded-[20px]` | `bg-white` | 5 |
| `min-h-[34px]` | `px-3 py-1.5` | `rounded-[10px]` | `-` | 4 |
| `min-h-[34px]` | `px-2.5 py-1` | `rounded-[10px]` | `bg-white` | 4 |
| `h-8` | `-` | `rounded-full` | `bg-[#F0F2F7]` | 4 |
| `h-[52px]` | `-` | `rounded-[14px]` | `bg-white` | 4 |
| `h-11` | `-` | `rounded-[12px]` | `bg-[#EBF0FF]` | 4 |
| `min-h-[68px]` | `p-3.5` | `rounded-[16px]` | `bg-[#EBF0FF] bg-white` | 4 |
| `-` | `px-2.5 py-1` | `rounded-[8px]` | `bg-white` | 4 |
| `min-h-[38px]` | `px-4 py-2` | `rounded-[14px]` | `bg-[#0044FC]` | 3 |
| `min-h-[40px]` | `px-3.5 py-2` | `rounded-[14px]` | `bg-[#F6F7FA]` | 3 |
| `min-h-[48px]` | `px-6 py-2.5` | `rounded-[14px]` | `bg-[#0044FC]` | 3 |
| `-` | `p-2` | `rounded-xl` | `-` | 3 |
| `min-h-[38px]` | `px-3 py-1.5` | `rounded-[10px]` | `bg-white` | 3 |
| `min-h-[44px]` | `py-2.5 px-4` | `rounded-xl` | `bg-[#F0F2F7]` | 3 |
| `-` | `px-3 py-2` | `rounded-xl` | `bg-white/10` | 3 |
| `h-[48px]` | `px-4` | `rounded-[14px]` | `bg-[#0044FC]` | 3 |
| `min-h-[40px]` | `py-2` | `rounded-xl` | `bg-[#EBF0FF]` | 3 |
| `-` | `p-3` | `rounded-xl` | `bg-[#EBF0FF] bg-white` | 3 |
| `h-11` | `-` | `rounded-xl` | `bg-white/15` | 3 |
| `h-11` | `-` | `rounded-[14px]` | `-` | 3 |
| `h-9` | `-` | `rounded-full` | `-` | 3 |
| `min-h-[40px]` | `px-3.5` | `rounded-full` | `bg-[#EBF0FF] bg-white` | 3 |
| `min-h-[40px]` | `px-4` | `rounded-full` | `bg-[#EBF0FF] bg-white` | 3 |
| `min-h-[42px]` | `px-3 py-2` | `rounded-[12px]` | `bg-white` | 3 |
| `min-h-[40px]` | `px-4 py-2` | `rounded-2xl` | `bg-[#EBF0FF] bg-white` | 3 |
| `h-11` | `-` | `rounded-[14px]` | `bg-white/12` | 3 |
| `h-11` | `px-[14px]` | `rounded-[22px]` | `bg-white/12` | 3 |
| `-` | `px-3 py-1.5` | `rounded-xl` | `bg-[#FFB547]` | 3 |
| `min-h-[42px]` | `px-3.5 py-2.5` | `rounded-[14px]` | `-` | 2 |

### Icons (131 distinct)

| Value | Uses |
| --- | --- |
| `CheckCircle2` | 54 |
| `MapPin` | 54 |
| `Clock` | 47 |
| `Check` | 45 |
| `ShieldCheck` | 42 |
| `X` | 38 |
| `Calendar` | 31 |
| `Car` | 28 |
| `Star` | 28 |
| `Play` | 28 |
| `ChevronRight` | 22 |
| `Building2` | 19 |
| `ArrowLeft` | 19 |
| `Award` | 18 |
| `Film` | 18 |
| `AlertCircle` | 18 |
| `RefreshCw` | 17 |
| `Plus` | 16 |
| `Smartphone` | 15 |
| `Trash2` | 14 |
| `AlertTriangle` | 14 |
| `RotateCcw` | 14 |
| `MessageCircle` | 13 |
| `Globe` | 13 |
| `Lock` | 12 |
| `Navigation` | 12 |
| `Eye` | 11 |
| `Bell` | 11 |
| `CreditCard` | 10 |
| `Send` | 9 |
| `Search` | 9 |
| `ExternalLink` | 9 |
| `Image` | 9 |
| `Download` | 8 |
| `Package` | 8 |
| `Edit3` | 8 |
| `XCircle` | 8 |
| `Users` | 7 |
| `Phone` | 7 |
| `Sparkles` | 7 |
| `User` | 7 |
| `Wrench` | 7 |
| `FileText` | 6 |
| `Copy` | 6 |
| `EyeOff` | 6 |
| `Upload` | 6 |
| `PhoneCall` | 6 |
| `GraduationCap` | 5 |
| `UserPlus` | 5 |
| `DollarSign` | 5 |
| `UserCheck` | 5 |
| `SlidersHorizontal` | 5 |
| `KeyRound` | 5 |
| `ChevronDown` | 5 |
| `MessageSquare` | 5 |
| `ArrowRight` | 5 |
| `BookOpen` | 5 |
| `TrendingUp` | 4 |
| `Compass` | 4 |
| `Layers` | 4 |
| `ChevronLeft` | 4 |
| `CheckCircle` | 4 |
| `Share2` | 4 |
| `Zap` | 4 |
| `Truck` | 4 |
| `BellRing` | 3 |
| `LogOut` | 3 |
| `Presentation` | 3 |
| `Activity` | 3 |
| `FileSpreadsheet` | 3 |
| `Building` | 3 |
| `Inbox` | 3 |
| `FileCheck` | 3 |
| `Wallet` | 3 |
| `Receipt` | 3 |
| `PlusCircle` | 3 |
| `Pause` | 3 |
| `Crosshair` | 3 |
| `HelpCircle` | 3 |
| `Scale` | 3 |
| `AlertOctagon` | 3 |
| `Briefcase` | 2 |
| `Target` | 2 |
| `Power` | 2 |
| `Info` | 2 |
| `ChevronUp` | 2 |
| `CheckCheck` | 2 |
| `ArrowUpRight` | 2 |
| `Loader2` | 2 |
| `CalendarCheck` | 2 |
| `PlayCircle` | 2 |
| `ScanEye` | 2 |
| `ShieldAlert` | 2 |
| `Radio` | 2 |
| `Flag` | 1 |
| `PieChart` | 1 |
| `BarChart3` | 1 |
| `Percent` | 1 |
| `Mail` | 1 |
| `Edit2` | 1 |
| `PauseCircle` | 1 |
| `Minus` | 1 |
| `Sun` | 1 |
| `Sunset` | 1 |
| `Moon` | 1 |
| `Save` | 1 |
| `FileDown` | 1 |
| `ReceiptText` | 1 |
| `CalendarDays` | 1 |
| `Heart` | 1 |
| `Map` | 1 |
| `ThumbsUp` | 1 |
| `ClipboardCheck` | 1 |
| `Volume2` | 1 |
| `VolumeX` | 1 |
| `Gauge` | 1 |
| `CarFront` | 1 |
| `Lightbulb` | 1 |
| `Cpu` | 1 |
| `Battery` | 1 |
| `Disc` | 1 |
| `Fuel` | 1 |
| `Repeat` | 1 |
| `Home` | 1 |
| `UserCircle2` | 1 |
| `Share` | 1 |
| `PlusSquare` | 1 |
| `WifiOff` | 1 |
| `QrCode` | 1 |
| `ClipboardPaste` | 1 |
| `Link` | 1 |

### Logic inside UI files, largest first

| File | Lines | API calls | useState | useEffect | useMemo | Arabic strings | Hex colours |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `src/core/store/AppContext.tsx` | 1555 | 33 | 49 | 8 | 1 | 40 | 0 |
| `src/features/center/CenterWebPortal.tsx` | 3662 | 25 | 43 | 3 | 0 | 314 | 715 |
| `src/features/coach/InstructorDashboard.tsx` | 2952 | 16 | 37 | 3 | 1 | 241 | 535 |
| `src/features/learn/StudentLearnHome.tsx` | 4307 | 9 | 54 | 5 | 12 | 238 | 416 |
| `src/features/admin/views/CentersManagementView.tsx` | 2976 | 12 | 40 | 4 | 3 | 253 | 582 |
| `src/features/onboarding/InstructorOnboardingFlow.tsx` | 1594 | 3 | 33 | 2 | 0 | 100 | 177 |
| `src/features/learn/TheoryDashboard.tsx` | 1375 | 4 | 25 | 2 | 0 | 76 | 284 |
| `src/features/coach/EarningsPayoutsDashboard.tsx` | 840 | 6 | 19 | 1 | 0 | 102 | 156 |
| `src/features/onboarding/StudentOnboardingFlow.tsx` | 1188 | 3 | 23 | 2 | 0 | 85 | 133 |
| `src/features/admin/views/FinanceDesk.tsx` | 89 | 9 | 5 | 1 | 0 | 28 | 13 |
| `src/features/admin/views/OnboardingQueueView.tsx` | 977 | 5 | 10 | 1 | 0 | 82 | 219 |
| `src/features/admin/views/InstructorVerificationView.tsx` | 1164 | 3 | 11 | 1 | 0 | 119 | 235 |
| `src/features/center/CenterPackagesTab.tsx` | 1064 | 4 | 10 | 0 | 5 | 74 | 186 |
| `src/features/learn/TheoryVideoStage.tsx` | 1646 | 0 | 10 | 6 | 0 | 111 | 412 |
| `src/features/onboarding/PhoneOtpVerification.tsx` | 390 | 2 | 13 | 1 | 0 | 27 | 42 |
| `src/features/chat/BookingMeetingPointChatModal.tsx` | 495 | 3 | 7 | 2 | 0 | 29 | 55 |
| `src/features/learn/CoachBookingJourneyModal.tsx` | 1307 | 2 | 12 | 1 | 3 | 87 | 185 |
| `src/features/onboarding/DrevoLoginScreen.tsx` | 488 | 2 | 12 | 1 | 0 | 33 | 42 |
| `src/features/payments/PaymentGatewayModal.tsx` | 971 | 1 | 11 | 2 | 0 | 76 | 187 |
| `src/features/admin/views/PackagesManagementView.tsx` | 684 | 0 | 16 | 0 | 0 | 59 | 166 |
| `src/features/learn/InteractiveBookingCalendarModal.tsx` | 903 | 2 | 8 | 1 | 3 | 81 | 124 |
| `src/features/learn/PrototypeLearnScreen.tsx` | 1287 | 0 | 12 | 2 | 4 | 64 | 157 |
| `src/features/profile/StudentProfileView.tsx` | 718 | 1 | 13 | 0 | 0 | 60 | 116 |
| `src/features/admin/views/ActivityLogView.tsx` | 41 | 3 | 2 | 1 | 0 | 11 | 14 |
| `src/features/learn/StudentOnboardingModal.tsx` | 477 | 1 | 10 | 0 | 0 | 43 | 58 |
| `src/features/center/DriverPackagesModal.tsx` | 549 | 2 | 4 | 1 | 0 | 31 | 69 |
| `src/features/learn/PrototypeCenterRequestModal.tsx` | 1107 | 0 | 8 | 2 | 1 | 71 | 151 |
| `src/features/learn/InstructorDiscoveryModal.tsx` | 723 | 0 | 11 | 0 | 1 | 48 | 141 |
| `src/features/learn/StudentRatingModal.tsx` | 349 | 1 | 8 | 0 | 0 | 31 | 61 |
| `src/features/life/rescue/RescueSosHome.tsx` | 519 | 0 | 9 | 1 | 0 | 47 | 64 |
| `src/features/learn/NearbyInstructorsMapView.tsx` | 418 | 0 | 6 | 2 | 5 | 23 | 60 |
| `src/shared/ui/MediaAssetManager.tsx` | 671 | 0 | 10 | 0 | 0 | 40 | 95 |
| `src/features/demo/CenterPitchDemoView.tsx` | 1030 | 0 | 5 | 2 | 1 | 121 | 108 |
| `src/features/learn/InstructorReviewsModal.tsx` | 315 | 1 | 4 | 1 | 0 | 18 | 72 |
| `src/app/MobileAppShell.tsx` | 427 | 0 | 4 | 2 | 0 | 0 | 9 |
| `src/features/account/AccountSwitcherSheet.tsx` | 338 | 1 | 3 | 1 | 0 | 29 | 33 |
| `src/features/admin/AdminSignIn.tsx` | 48 | 1 | 5 | 0 | 0 | 8 | 13 |
| `src/features/admin/AdminWebPortal.tsx` | 1070 | 1 | 3 | 1 | 0 | 143 | 254 |
| `src/features/learn/PrototypeLessonScenarioModal.tsx` | 890 | 0 | 6 | 1 | 0 | 73 | 133 |
| `src/features/account/AccountActions.tsx` | 57 | 1 | 4 | 0 | 0 | 13 | 12 |
| `src/features/admin/views/PlatformAnalyticsView.tsx` | 565 | 1 | 2 | 1 | 0 | 73 | 131 |
| `src/features/notifications/NotificationsModalOrDrawer.tsx` | 254 | 2 | 1 | 0 | 0 | 15 | 35 |
| `src/features/admin/views/BusinessPlanView.tsx` | 717 | 0 | 6 | 0 | 0 | 105 | 187 |
| `src/features/learn/BookingConfirmation.tsx` | 509 | 0 | 4 | 1 | 0 | 28 | 104 |
| `src/features/life/garage/AddServiceRecordModal.tsx` | 145 | 0 | 4 | 1 | 0 | 13 | 12 |
| `src/features/life/rescue/LiveRescueDispatchModal.tsx` | 335 | 0 | 4 | 1 | 0 | 38 | 45 |
| `src/shared/ui/LocationPointsEditor.tsx` | 425 | 0 | 6 | 0 | 1 | 24 | 69 |
| `src/features/learn/PrototypeBookNextSlotModal.tsx` | 326 | 0 | 3 | 1 | 2 | 16 | 44 |
| `src/platform/pwa/PWAInstallButton.tsx` | 326 | 0 | 3 | 1 | 1 | 26 | 45 |
| `src/features/coach/ReschedulePromptModal.tsx` | 302 | 0 | 4 | 0 | 0 | 22 | 56 |
| `src/features/learn/ReelsFeedModal.tsx` | 569 | 0 | 4 | 0 | 1 | 35 | 14 |
| `src/features/learn/StudentCancelLessonModal.tsx` | 336 | 0 | 4 | 0 | 1 | 17 | 58 |
| `src/navigation/MobileNavigationContext.tsx` | 66 | 0 | 4 | 0 | 0 | 0 | 0 |
| `src/features/learn/InstructorMediaProfileModal.tsx` | 478 | 0 | 3 | 0 | 0 | 29 | 85 |
| `src/features/learn/MultiSessionBookingModal.tsx` | 446 | 0 | 3 | 0 | 3 | 26 | 74 |
| `src/features/life/care/CareDiagnosticsHome.tsx` | 375 | 0 | 3 | 0 | 0 | 24 | 80 |
| `src/features/life/care/ServiceCenterBookingModal.tsx` | 175 | 0 | 3 | 0 | 0 | 16 | 32 |
| `src/features/life/garage/GarageLogbookHome.tsx` | 303 | 0 | 3 | 0 | 0 | 28 | 40 |

## Mobile

### Elements (19 distinct)

| Value | Uses |
| --- | --- |
| `Text` | 1708 |
| `TouchableOpacity` | 471 |
| `DrevoButton` | 97 |
| `ScrollView` | 60 |
| `TextInputField` | 53 |
| `DrevoModal` | 35 |
| `TextInput` | 35 |
| `Image` | 27 |
| `Avatar` | 25 |
| `Modal` | 20 |
| `ActivityIndicator` | 20 |
| `CobaltWaveHeader` | 15 |
| `DrevoLogo` | 14 |
| `KeyboardAvoidingView` | 10 |
| `MapViewCard` | 9 |
| `Pressable` | 6 |
| `SafeAreaView` | 1 |
| `FlatList` | 1 |
| `Animated.View` | 1 |

### Font sizes (31 distinct)

| Value | Uses |
| --- | --- |
| `12` | 362 |
| `11` | 303 |
| `13` | 147 |
| `10` | 134 |
| `14` | 116 |
| `15` | 70 |
| `16` | 46 |
| `12.5` | 26 |
| `20` | 18 |
| `17` | 17 |
| `18` | 11 |
| `11.5` | 11 |
| `28` | 11 |
| `10.5` | 8 |
| `9` | 7 |
| `13.5` | 7 |
| `22` | 6 |
| `21` | 3 |
| `15.5` | 3 |
| `32` | 2 |
| `26` | 2 |
| `19` | 2 |
| `9.5` | 2 |
| `30` | 1 |
| `8` | 1 |
| `24` | 1 |
| `16.5` | 1 |
| `25` | 1 |
| `27` | 1 |
| `31` | 1 |
| `38` | 1 |

### Font weights (6 distinct)

| Value | Uses |
| --- | --- |
| `700` | 501 |
| `800` | 336 |
| `600` | 132 |
| `500` | 110 |
| `900` | 52 |
| `400` | 1 |

### Line heights (18 distinct)

| Value | Uses |
| --- | --- |
| `18` | 41 |
| `22` | 21 |
| `20` | 19 |
| `16` | 19 |
| `17` | 15 |
| `19` | 10 |
| `34` | 10 |
| `24` | 9 |
| `21` | 7 |
| `28` | 4 |
| `17.5` | 2 |
| `26` | 2 |
| `11` | 1 |
| `14` | 1 |
| `31` | 1 |
| `33` | 1 |
| `37` | 1 |
| `15` | 1 |

### Letter spacing (10 distinct)

| Value | Uses |
| --- | --- |
| `-0.5` | 6 |
| `0.5` | 3 |
| `-0.3` | 3 |
| `0.6` | 3 |
| `-0.4` | 3 |
| `1` | 1 |
| `3` | 1 |
| `-0.6` | 1 |
| `0.8` | 1 |
| `-0.25` | 1 |

### Font families (1 distinct)

| Value | Uses |
| --- | --- |
| `DREVO_TYPE.mono.fontFamily` | 29 |

### Text colours (46 distinct)

| Value | Uses |
| --- | --- |
| `#0A1230` | 385 |
| `#5F6582` | 266 |
| `#0044FC` | 197 |
| `#FFFFFF` | 166 |
| `#3D4466` | 148 |
| `#B42318` | 39 |
| `#0B8A4E` | 37 |
| `#0B7A4B` | 34 |
| `#DCE4FF` | 28 |
| `#7A4D00` | 18 |
| `#FFB547` | 12 |
| `#C27803` | 10 |
| `RGBA(255,255,255,0.75)` | 9 |
| `#9DB7FF` | 7 |
| `RGBA(255,255,255,0.9)` | 5 |
| `#C9CEDB` | 5 |
| `RGBA(255,255,255,0.85)` | 5 |
| `RGBA(255,255,255,0.65)` | 4 |
| `#DC2626` | 4 |
| `RGBA(255,255,255,0.88)` | 3 |
| `RGBA(255,255,255,0.72)` | 3 |
| `#8A5A00` | 3 |
| `#0030B8` | 3 |
| `#A6E2C4` | 2 |
| `#5CE19E` | 2 |
| `RGBA(255,255,255,0.7)` | 2 |
| `#6EE7B7` | 2 |
| `RGBA(255,255,255,0.8)` | 2 |
| `#5E130C` | 2 |
| `RGBA(0,68,252,0.85)` | 2 |
| `#059669` | 2 |
| `#C4CBDB` | 1 |
| `RGBA(255,255,255,0.68)` | 1 |
| `RGBA(255,255,255,0.6)` | 1 |
| `RGBA(255,255,255,0.92)` | 1 |
| `#991B1B` | 1 |
| `#B91C1C` | 1 |
| `#92400E` | 1 |
| `#B45309` | 1 |
| `RGBA(255,255,255,0.82)` | 1 |
| `#DCE5FF` | 1 |
| `#4AE396` | 1 |
| `RGBA(0,68,252,0.82)` | 1 |
| `#64748B` | 1 |
| `#FFDFA8` | 1 |
| `#D97706` | 1 |

### Size, weight and line height together: top 60 of 141 (60 distinct)

| Size | Weight | Line height | Uses |
| --- | --- | --- | --- |
| `12` | `700` | `-` | 140 |
| `11` | `700` | `-` | 121 |
| `11` | `-` | `-` | 82 |
| `12` | `800` | `-` | 77 |
| `10` | `700` | `-` | 53 |
| `14` | `700` | `-` | 45 |
| `13` | `700` | `-` | 45 |
| `12` | `600` | `-` | 42 |
| `13` | `800` | `-` | 40 |
| `10` | `-` | `-` | 39 |
| `11` | `800` | `-` | 36 |
| `12` | `-` | `-` | 35 |
| `11` | `600` | `-` | 34 |
| `14` | `800` | `-` | 31 |
| `15` | `700` | `-` | 26 |
| `10` | `800` | `-` | 24 |
| `12` | `500` | `-` | 23 |
| `12` | `-` | `18` | 19 |
| `11` | `-` | `16` | 16 |
| `15` | `800` | `-` | 16 |
| `16` | `700` | `-` | 16 |
| `13` | `500` | `-` | 15 |
| `10` | `600` | `-` | 14 |
| `13` | `600` | `-` | 12 |
| `16` | `800` | `-` | 10 |
| `15` | `500` | `22` | 10 |
| `28` | `800` | `34` | 10 |
| `20` | `800` | `-` | 9 |
| `11` | `500` | `-` | 8 |
| `14` | `500` | `20` | 8 |
| `13` | `500` | `18` | 8 |
| `14` | `600` | `-` | 7 |
| `16` | `900` | `-` | 7 |
| `14` | `900` | `-` | 7 |
| `17` | `700` | `-` | 7 |
| `20` | `900` | `-` | 6 |
| `17` | `800` | `-` | 6 |
| `12.5` | `800` | `-` | 6 |
| `12.5` | `700` | `-` | 6 |
| `12` | `900` | `-` | 5 |
| `15` | `900` | `-` | 5 |
| `14` | `500` | `-` | 5 |
| `11.5` | `-` | `-` | 5 |
| `18` | `800` | `-` | 4 |
| `13` | `-` | `-` | 4 |
| `13` | `900` | `-` | 4 |
| `18` | `900` | `-` | 4 |
| `12` | `500` | `18` | 4 |
| `10.5` | `700` | `-` | 4 |
| `12` | `500` | `17` | 4 |
| `9` | `700` | `-` | 3 |
| `13` | `500` | `19` | 3 |
| `12.5` | `500` | `18` | 3 |
| `13` | `600` | `18` | 3 |
| `12.5` | `600` | `-` | 3 |
| `22` | `800` | `28` | 3 |
| `15` | `-` | `22` | 3 |
| `18` | `800` | `24` | 3 |
| `14` | `700` | `20` | 3 |
| `16` | `600` | `-` | 3 |

### Corner radius, all elements (43 distinct)

| Value | Uses |
| --- | --- |
| `12` | 160 |
| `14` | 128 |
| `16` | 106 |
| `10` | 72 |
| `DREVO_RADII.card` | 47 |
| `8` | 46 |
| `18` | 41 |
| `999` | 35 |
| `20` | 31 |
| `DREVO_RADII.control` | 18 |
| `6` | 15 |
| `99` | 14 |
| `11` | 12 |
| `22` | 10 |
| `13` | 9 |
| `4` | 8 |
| `24` | 8 |
| `3` | 8 |
| `5` | 7 |
| `DREVO_RADII.cardLg` | 7 |
| `DREVO_RADII.button` | 6 |
| `DREVO_RADII.sheet` | 5 |
| `2` | 4 |
| `9` | 3 |
| `48` | 3 |
| `7` | 3 |
| `15` | 2 |
| `DREVO_RADII.pillSegmentWrap` | 2 |
| `DREVO_RADII.pillSegment` | 2 |
| `17` | 2 |
| `60` | 1 |
| `DREVO_RADII.input` | 1 |
| `68` | 1 |
| `62` | 1 |
| `DREVO_RADII.badge` | 1 |
| `19` | 1 |
| `28` | 1 |
| `30` | 1 |
| `23` | 1 |
| `32` | 1 |
| `64` | 1 |
| `26` | 1 |
| `DREVO_RADII.sheetTop` | 1 |

### Padding (53 distinct)

| Value | Uses |
| --- | --- |
| `padding 14` | 81 |
| `padding 12` | 72 |
| `paddingHorizontal 12` | 67 |
| `paddingHorizontal 10` | 63 |
| `paddingHorizontal 14` | 58 |
| `paddingHorizontal 20` | 55 |
| `padding 16` | 54 |
| `paddingHorizontal 16` | 53 |
| `paddingHorizontal 8` | 37 |
| `padding 10` | 33 |
| `paddingVertical 8` | 32 |
| `paddingVertical 4` | 28 |
| `paddingVertical 6` | 24 |
| `paddingHorizontal 18` | 22 |
| `paddingVertical 3` | 18 |
| `paddingVertical 12` | 17 |
| `paddingVertical 5` | 17 |
| `paddingVertical 10` | 17 |
| `paddingVertical 7` | 16 |
| `paddingVertical 2` | 15 |
| `padding 20` | 14 |
| `padding 24` | 13 |
| `padding 8` | 11 |
| `padding 4` | 10 |
| `paddingHorizontal 6` | 10 |
| `paddingVertical 14` | 9 |
| `paddingVertical 9` | 9 |
| `paddingVertical 28` | 5 |
| `paddingHorizontal 24` | 5 |
| `padding 18` | 5 |
| `padding 6` | 4 |
| `padding 15` | 4 |
| `paddingVertical 16` | 3 |
| `padding 3` | 3 |
| `paddingHorizontal 7` | 3 |
| `paddingHorizontal 2` | 3 |
| `paddingHorizontal 32` | 3 |
| `paddingHorizontal 4` | 3 |
| `paddingHorizontal 9` | 2 |
| `padding 5` | 2 |
| `padding 28` | 2 |
| `paddingVertical 32` | 2 |
| `padding 32` | 1 |
| `padding 22` | 1 |
| `paddingVertical 22` | 1 |
| `padding 13` | 1 |
| `paddingHorizontal 11` | 1 |
| `padding 9` | 1 |
| `paddingVertical 40` | 1 |
| `paddingHorizontal 15` | 1 |
| `paddingHorizontal 22` | 1 |
| `padding 2` | 1 |
| `paddingVertical 34` | 1 |

### Gap (16 distinct)

| Value | Uses |
| --- | --- |
| `8` | 298 |
| `6` | 245 |
| `10` | 218 |
| `12` | 136 |
| `4` | 123 |
| `2` | 52 |
| `14` | 50 |
| `5` | 30 |
| `3` | 25 |
| `16` | 21 |
| `7` | 10 |
| `20` | 5 |
| `18` | 4 |
| `22` | 3 |
| `48` | 1 |
| `1` | 1 |

### Button heights (31 distinct)

| Value | Uses |
| --- | --- |
| `-` | 178 |
| `44` | 67 |
| `52` | 60 |
| `40` | 27 |
| `36` | 24 |
| `46` | 17 |
| `48` | 15 |
| `42` | 13 |
| `38` | 12 |
| `60` | 10 |
| `34` | 9 |
| `32` | 8 |
| `54` | 5 |
| `50` | 5 |
| `62` | 3 |
| `56` | 2 |
| `6` | 2 |
| `76` | 2 |
| `68` | 2 |
| `72` | 2 |
| `16` | 2 |
| `28` | 2 |
| `cardHeight` | 2 |
| `height` | 1 |
| `26` | 1 |
| `136` | 1 |
| `64` | 1 |
| `22` | 1 |
| `18` | 1 |
| `208` | 1 |
| `124` | 1 |

### Button padding (vertical/horizontal) (49 distinct)

| Value | Uses |
| --- | --- |
| `-/-` | 184 |
| `-/14` | 33 |
| `-/12` | 22 |
| `-/20` | 21 |
| `-/16` | 18 |
| `14/14` | 14 |
| `12/20` | 13 |
| `12/12` | 13 |
| `5/10` | 12 |
| `8/12` | 10 |
| `10/10` | 9 |
| `7/12` | 9 |
| `-/10` | 8 |
| `9/12` | 8 |
| `12/16` | 8 |
| `6/10` | 7 |
| `6/12` | 7 |
| `16/16` | 7 |
| `7/10` | 6 |
| `8/-` | 5 |
| `8/14` | 5 |
| `-/18` | 5 |
| `12/14` | 5 |
| `8/10` | 4 |
| `6/6` | 4 |
| `14/16` | 4 |
| `4/10` | 3 |
| `9/10` | 3 |
| `10/14` | 3 |
| `6/8` | 3 |
| `8/8` | 2 |
| `-/6` | 2 |
| `2/-` | 2 |
| `5/8` | 2 |
| `4/-` | 2 |
| `-/size` | 1 |
| `10/18` | 1 |
| `9/16` | 1 |
| `-/11` | 1 |
| `4/4` | 1 |
| `10/12` | 1 |
| `15/15` | 1 |
| `-/15` | 1 |
| `5/5` | 1 |
| `8/16` | 1 |
| `-/24` | 1 |
| `6/16` | 1 |
| `4/8` | 1 |
| `12/6` | 1 |

### Button radius (25 distinct)

| Value | Uses |
| --- | --- |
| `12` | 100 |
| `14` | 93 |
| `-` | 83 |
| `10` | 48 |
| `8` | 31 |
| `DREVO_RADII.control` | 25 |
| `16` | 20 |
| `18` | 17 |
| `999` | 13 |
| `20` | 10 |
| `DREVO_RADII.button` | 6 |
| `DREVO_RADII.card` | 6 |
| `22` | 6 |
| `13` | 5 |
| `DREVO_RADII.pillSegment` | 3 |
| `11` | 2 |
| `68` | 1 |
| `99` | 1 |
| `19` | 1 |
| `17` | 1 |
| `6` | 1 |
| `5` | 1 |
| `3` | 1 |
| `9` | 1 |
| `26` | 1 |

### Button backgrounds (26 distinct)

| Value | Uses |
| --- | --- |
| `#FFFFFF` | 108 |
| `-` | 88 |
| `#0044FC` | 76 |
| `#EBF0FF` | 52 |
| `RGBA` | 45 |
| `#F0F2F7` | 26 |
| `#F6F7FA` | 21 |
| `#0A1230` | 12 |
| `#DBEAFE` | 10 |
| `#B42318` | 7 |
| `#E9ECF3` | 5 |
| `#FFB547` | 4 |
| `#0B8A4E` | 3 |
| `#DC2626` | 3 |
| `#EEF0F5` | 3 |
| `#E6F6EE` | 2 |
| `#FFF4DC` | 2 |
| `#FEF2F2` | 2 |
| `ACTIVE` | 1 |
| `#E4E7EF` | 1 |
| `#000000` | 1 |
| `#FDECEA` | 1 |
| `TRANSPARENT` | 1 |
| `#25D366` | 1 |
| `#ECFDF5` | 1 |
| `#E6F5EC` | 1 |

### Whole button styles: top 40 of 262 (40 distinct)

| Height | Padding | Radius | Background | Uses |
| --- | --- | --- | --- | --- |
| `-` | `-/-` | `-` | `-` | 54 |
| `52` | `-/-` | `14` | `#0044FC` | 15 |
| `44` | `-/-` | `14` | `#FFFFFF` | 10 |
| `52` | `12/20` | `14` | `#0044FC` | 10 |
| `60` | `12/16` | `-` | `-` | 8 |
| `40` | `-/-` | `12` | `#EBF0FF` | 7 |
| `52` | `-/20` | `14` | `#0044FC` | 7 |
| `52` | `-/20` | `DREVO_RADII.control` | `#0044FC` | 7 |
| `40` | `-/14` | `999` | `#FFFFFF` | 7 |
| `44` | `-/-` | `12` | `#EBF0FF` | 5 |
| `36` | `-/-` | `18` | `RGBA` | 4 |
| `44` | `-/-` | `14` | `RGBA` | 4 |
| `44` | `-/14` | `22` | `RGBA` | 4 |
| `38` | `-/-` | `10` | `#F0F2F7` | 4 |
| `-` | `14/14` | `18` | `#FFFFFF` | 3 |
| `-` | `7/10` | `10` | `#FFFFFF` | 3 |
| `-` | `7/12` | `12` | `#FFFFFF` | 3 |
| `-` | `5/10` | `8` | `#FFFFFF` | 3 |
| `44` | `-/20` | `12` | `#0044FC` | 3 |
| `-` | `9/12` | `12` | `#FFFFFF` | 3 |
| `-` | `12/14` | `14` | `#EBF0FF` | 3 |
| `52` | `-/-` | `14` | `#FFFFFF` | 3 |
| `44` | `-/-` | `DREVO_RADII.button` | `RGBA` | 3 |
| `-` | `7/12` | `12` | `#FFB547` | 3 |
| `-` | `6/8` | `8` | `RGBA` | 3 |
| `-` | `8/-` | `10` | `RGBA` | 3 |
| `44` | `-/-` | `12` | `RGBA` | 3 |
| `44` | `-/-` | `DREVO_RADII.control` | `#FFFFFF` | 3 |
| `54` | `-/-` | `-` | `-` | 2 |
| `36` | `-/12` | `10` | `#FFFFFF` | 2 |
| `32` | `-/10` | `10` | `#F0F2F7` | 2 |
| `36` | `-/12` | `10` | `RGBA` | 2 |
| `-` | `12/12` | `12` | `#F6F7FA` | 2 |
| `-` | `2/-` | `-` | `-` | 2 |
| `-` | `5/10` | `8` | `RGBA` | 2 |
| `-` | `5/8` | `8` | `#FFFFFF` | 2 |
| `36` | `6/12` | `10` | `#0044FC` | 2 |
| `42` | `8/10` | `12` | `#EBF0FF` | 2 |
| `36` | `-/-` | `12` | `RGBA` | 2 |
| `44` | `-/-` | `14` | `#F6F7FA` | 2 |

### Icons (112 distinct)

| Value | Uses |
| --- | --- |
| `MapPin` | 41 |
| `Check` | 38 |
| `Clock` | 31 |
| `CheckCircle2` | 30 |
| `ShieldCheck` | 30 |
| `Star` | 25 |
| `Play` | 25 |
| `Calendar` | 23 |
| `Car` | 21 |
| `X` | 20 |
| `ChevronRight` | 19 |
| `ArrowLeft` | 17 |
| `Building2` | 14 |
| `AlertCircle` | 14 |
| `Navigation` | 13 |
| `MessageCircle` | 13 |
| `Globe` | 11 |
| `Award` | 11 |
| `Plus` | 10 |
| `Lock` | 10 |
| `Send` | 9 |
| `RefreshCw` | 9 |
| `Smartphone` | 9 |
| `ExternalLink` | 8 |
| `Bell` | 8 |
| `AlertTriangle` | 8 |
| `CreditCard` | 8 |
| `Trash2` | 7 |
| `ChevronDown` | 7 |
| `Film` | 7 |
| `PhoneCall` | 6 |
| `RotateCcw` | 6 |
| `FileText` | 5 |
| `User` | 5 |
| `Sparkles` | 5 |
| `Search` | 5 |
| `Wrench` | 5 |
| `GraduationCap` | 4 |
| `Users` | 4 |
| `Compass` | 4 |
| `MessageSquare` | 4 |
| `Phone` | 4 |
| `Share2` | 4 |
| `Truck` | 4 |
| `LogOut` | 3 |
| `Presentation` | 3 |
| `UserPlus` | 3 |
| `Crosshair` | 3 |
| `Copy` | 3 |
| `Receipt` | 3 |
| `Edit3` | 3 |
| `Pause` | 3 |
| `Eye` | 3 |
| `BookOpen` | 3 |
| `Zap` | 3 |
| `Gauge` | 3 |
| `SlidersHorizontal` | 3 |
| `UserCheck` | 3 |
| `Inbox` | 3 |
| `BellRing` | 2 |
| `ScanFace` | 2 |
| `Info` | 2 |
| `ArrowUpRight` | 2 |
| `Wallet` | 2 |
| `PlusCircle` | 2 |
| `Upload` | 2 |
| `Scale` | 2 |
| `Activity` | 2 |
| `Download` | 2 |
| `Radio` | 2 |
| `AlertOctagon` | 2 |
| `ShieldAlert` | 2 |
| `Image` | 2 |
| `ChevronLeft` | 2 |
| `ArrowRight` | 2 |
| `CalendarCheck` | 2 |
| `Layers` | 2 |
| `Settings2` | 2 |
| `Minus` | 2 |
| `Package` | 2 |
| `Flag` | 1 |
| `Home` | 1 |
| `UserCircle2` | 1 |
| `DollarSign` | 1 |
| `FileCheck` | 1 |
| `Moon` | 1 |
| `Power` | 1 |
| `Save` | 1 |
| `Sun` | 1 |
| `Sunset` | 1 |
| `XCircle` | 1 |
| `Lightbulb` | 1 |
| `Cpu` | 1 |
| `Battery` | 1 |
| `Disc` | 1 |
| `Fuel` | 1 |
| `CheckCheck` | 1 |
| `Building` | 1 |
| `ReceiptText` | 1 |
| `CheckCircle` | 1 |
| `ChevronUp` | 1 |
| `Heart` | 1 |
| `Target` | 1 |
| `TrendingUp` | 1 |
| `ThumbsUp` | 1 |
| `EyeOff` | 1 |
| `Map` | 1 |
| `HelpCircle` | 1 |
| `Repeat` | 1 |
| `CarFront` | 1 |
| `Volume2` | 1 |
| `VolumeX` | 1 |

### Logic inside UI files, largest first

| File | Lines | API calls | useState | useEffect | useMemo | Arabic strings | Hex colours |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `apps/mobile/src/context/MobileAppContext.tsx` | 1467 | 33 | 49 | 7 | 1 | 47 | 0 |
| `apps/mobile/src/screens/portals/CenterPortalScreen.tsx` | 2291 | 13 | 55 | 3 | 0 | 117 | 53 |
| `apps/mobile/src/screens/student/StudentLearnHomeScreen.tsx` | 6598 | 9 | 59 | 7 | 17 | 234 | 63 |
| `apps/mobile/src/screens/coach/InstructorDashboardScreen.tsx` | 2703 | 15 | 36 | 3 | 2 | 145 | 38 |
| `apps/mobile/src/screens/onboarding/InstructorOnboardingFlow.tsx` | 1931 | 3 | 33 | 1 | 0 | 92 | 37 |
| `apps/mobile/src/screens/coach/EarningsPayoutsDashboard.tsx` | 1055 | 6 | 19 | 1 | 0 | 88 | 8 |
| `apps/mobile/src/screens/portals/CenterPackagesMobileSection.tsx` | 1302 | 5 | 20 | 1 | 3 | 64 | 31 |
| `apps/mobile/src/screens/onboarding/StudentOnboardingFlow.tsx` | 1803 | 3 | 23 | 1 | 0 | 81 | 37 |
| `apps/mobile/src/screens/modals/BookingMeetingPointChatModal.tsx` | 1000 | 3 | 7 | 2 | 0 | 28 | 15 |
| `apps/mobile/src/screens/modals/CoachBookingJourneyModal.tsx` | 2040 | 2 | 12 | 1 | 3 | 87 | 19 |
| `apps/mobile/src/screens/onboarding/DrevoLoginScreen.tsx` | 798 | 2 | 12 | 1 | 0 | 31 | 15 |
| `apps/mobile/src/screens/modals/PaymentGatewayModal.tsx` | 1800 | 1 | 11 | 2 | 0 | 76 | 21 |
| `apps/mobile/src/screens/student/TheoryVideoStage.tsx` | 1639 | 0 | 12 | 3 | 0 | 80 | 388 |
| `apps/mobile/src/screens/modals/InteractiveBookingCalendarModal.tsx` | 1601 | 2 | 8 | 1 | 3 | 78 | 12 |
| `apps/mobile/src/screens/student/StudentProfileScreen.tsx` | 1208 | 1 | 13 | 0 | 0 | 68 | 11 |
| `apps/mobile/src/screens/student/PrototypeLearnScreen.tsx` | 2037 | 0 | 11 | 2 | 4 | 60 | 36 |
| `apps/mobile/src/screens/modals/StudentOnboardingModal.tsx` | 803 | 1 | 10 | 0 | 0 | 43 | 9 |
| `apps/mobile/src/screens/modals/PrototypeCenterRequestModal.tsx` | 2313 | 0 | 8 | 2 | 1 | 81 | 22 |
| `apps/mobile/src/screens/modals/InstructorDiscoveryModal.tsx` | 1479 | 0 | 11 | 0 | 2 | 49 | 12 |
| `apps/mobile/src/screens/life/RescueSosScreen.tsx` | 924 | 0 | 8 | 1 | 0 | 45 | 14 |
| `apps/mobile/src/screens/modals/StudentRatingModal.tsx` | 575 | 1 | 7 | 0 | 0 | 31 | 6 |
| `apps/mobile/App.tsx` | 776 | 0 | 5 | 2 | 0 | 0 | 15 |
| `apps/mobile/src/screens/modals/InstructorReviewsModal.tsx` | 597 | 1 | 4 | 1 | 0 | 17 | 5 |
| `apps/mobile/src/screens/student/NearbyInstructorsMapView.tsx` | 713 | 0 | 5 | 2 | 5 | 22 | 8 |
| `apps/mobile/src/screens/modals/PrototypeLessonScenarioModal.tsx` | 1429 | 0 | 6 | 1 | 0 | 72 | 28 |
| `apps/mobile/src/components/AccountActions.tsx` | 61 | 1 | 4 | 0 | 0 | 13 | 0 |
| `apps/mobile/src/components/LocationPointsEditor.tsx` | 713 | 0 | 6 | 0 | 1 | 23 | 18 |
| `apps/mobile/src/screens/life/AddServiceRecordModal.tsx` | 192 | 0 | 4 | 1 | 0 | 13 | 1 |
| `apps/mobile/src/screens/life/LiveRescueDispatchModal.tsx` | 651 | 0 | 4 | 1 | 0 | 37 | 10 |
| `apps/mobile/src/screens/modals/BookingConfirmation.tsx` | 873 | 0 | 4 | 1 | 0 | 27 | 4 |
| `apps/mobile/src/screens/portals/CenterPitchDemoScreen.tsx` | 1211 | 0 | 4 | 1 | 0 | 107 | 35 |
| `apps/mobile/src/components/AccountSwitcherSheet.tsx` | 597 | 1 | 2 | 0 | 0 | 25 | 5 |
| `apps/mobile/src/navigation/MobileNavigationContext.tsx` | 76 | 0 | 5 | 0 | 0 | 0 | 0 |
| `apps/mobile/src/screens/modals/PrototypeBookNextSlotModal.tsx` | 600 | 0 | 3 | 1 | 2 | 23 | 1 |
| `apps/mobile/src/screens/modals/ReelsFeedModal.tsx` | 903 | 0 | 5 | 0 | 1 | 31 | 30 |
| `apps/mobile/src/screens/coach/ReschedulePromptModal.tsx` | 342 | 0 | 4 | 0 | 0 | 19 | 3 |
| `apps/mobile/src/screens/modals/MultiSessionBookingModal.tsx` | 953 | 0 | 4 | 0 | 3 | 28 | 3 |
| `apps/mobile/src/screens/modals/StudentCancelLessonModal.tsx` | 523 | 0 | 4 | 0 | 1 | 16 | 6 |
| `apps/mobile/src/screens/life/CareDiagnosticsScreen.tsx` | 863 | 0 | 3 | 0 | 0 | 23 | 11 |
| `apps/mobile/src/screens/life/GarageLogbookScreen.tsx` | 635 | 0 | 3 | 0 | 0 | 28 | 7 |
| `apps/mobile/src/screens/life/ServiceCenterBookingModal.tsx` | 336 | 0 | 3 | 0 | 0 | 16 | 2 |
| `apps/mobile/src/screens/modals/InstructorMediaProfileModal.tsx` | 967 | 0 | 3 | 0 | 0 | 29 | 35 |

## Icons across both apps

Used on both: 110. Web only (21): BarChart3, Briefcase, CalendarDays, ClipboardCheck, ClipboardPaste, Edit2, FileDown, FileSpreadsheet, KeyRound, Link, Loader2, Mail, PauseCircle, Percent, PieChart, PlayCircle, PlusSquare, QrCode, ScanEye, Share, WifiOff. Mobile only (2): ScanFace, Settings2.
