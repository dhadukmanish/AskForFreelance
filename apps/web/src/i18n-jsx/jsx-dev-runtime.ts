// Dev build twin of ./jsx-runtime.
import * as R from 'react/jsx-dev-runtime';
import { translateProps } from '../lib/autoTranslate';

export const Fragment = R.Fragment;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const jsxDEV = (type: any, props: any, key: any, isStatic: any, source: any, self: any) => R.jsxDEV(type, translateProps(props), key, isStatic, source, self);
