import path from 'path'
import autoImportPlugin from 'unplugin-auto-import/vite'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export const autoImportConfig = autoImportPlugin({
  dts: path.resolve(dirname, 'auto-imports.d.ts'),
  exclude: [/node_modules/, /[\\/]view[\\/]component[\\/]/],
  imports: [
    'react',
    'react-router',
    'mobx',
    'mobx-react-lite',
    {
      'auto-bind': [['default', 'autoBind']],
      'first-di': ['reflection'],
      '@emotion/css': ['css', 'cx'],
      '@gitborlando/geo': ['AABB', 'OBB', 'XY', 'Angle'],
      'src/shared/common': ['isDEV'],
      'src/view/assets/assets': ['Assets'],
      'src/view/component/primitive/grid': ['Grid', 'G'],
      'src/view/styles/classes': ['classes'],
    },
    {
      from: 'react',
      exclude: [/node_modules/, /[\\/]view[\\/]component[\\/]/],
      imports: ['FC', 'ReactNode', 'ComponentPropsWithRef'],
      type: true,
    },
    { from: '@gitborlando/geo', imports: ['IXY'], type: true },
  ],
})
