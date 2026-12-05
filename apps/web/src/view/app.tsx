import { Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import 'src/view/app.css'
import 'src/view/styles/color'
import { ContextMenuComp, ContextMenuContext } from 'src/view/features/context-menu'
import { useGlobalServices } from 'src/view/hooks/use-services'
import { StudioComp } from 'src/view/studio'

const MobilePreviewPage = isDEV
  ? lazy(() =>
      import('src/view/pages/mobile-preview').then(({ MobilePreviewPage }) => ({
        default: MobilePreviewPage,
      })),
    )
  : undefined
const UiKitPage = isDEV ? lazy(() => import('src/view/pages/ui-kit')) : undefined

export const AppComp = () => {
  const { contextMenu } = useGlobalServices()

  return (
    <BrowserRouter>
      <ContextMenuContext.Provider value={contextMenu}>
        <Suspense fallback={null}>
          <Routes>
            <Route path='/' element={<StudioComp />} />
            {MobilePreviewPage && (
              <Route path='/preview' element={<MobilePreviewPage />} />
            )}
            {UiKitPage && <Route path='/ui-kit' element={<UiKitPage />} />}
            <Route path='*' element={<Navigate to='/' replace />} />
          </Routes>
        </Suspense>
        <ContextMenuComp />
      </ContextMenuContext.Provider>
    </BrowserRouter>
  )
}
