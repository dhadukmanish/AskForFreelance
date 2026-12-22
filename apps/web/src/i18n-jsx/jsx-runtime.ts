// JSX runtime that shows Gujarati UI text in English when the user's language is English.
import * as R from 'react/jsx-runtime';
import { translateProps } from '../lib/autoTranslate';

export const Fragment = R.Fragment;
type P = Parameters<typeof R.jsx>;
export const jsx = (type: P[0], props: P[1], key?: P[2]) => R.jsx(type, translateProps(props as Record<string, unknown>) as P[1], key);
export const jsxs = (type: P[0], props: P[1], key?: P[2]) => R.jsxs(type, translateProps(props as Record<string, unknown>) as P[1], key);
