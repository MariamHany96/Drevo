/** A text that changes with a number. English uses `one` and `other`. Arabic can use all six. */
export interface Plural { zero?: string; one?: string; two?: string; few?: string; many?: string; other: string }

/** Exactly the keys of T, all the way down, with other words in them. */
export type SameKeys<T> = { [K in keyof T]: T[K] extends string ? string : T[K] extends Plural ? Plural : SameKeys<T[K]> };
/** Every "feature.text" path in T. */
export type TextPath<T> = { [K in keyof T & string]: T[K] extends string | Plural ? K : `${K}.${TextPath<T[K]>}` }[keyof T & string];
