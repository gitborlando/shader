import { Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import 'src/view/app.css'
import 'src/view/styles/color'
import { ContextMenuComp, ContextMenuContext } from 'src/view/features/context-menu'
import { useGlobalServices } from 'src/view/hooks/use-services'
import { StudioComp } from 'src/view/studio'

const UiKitPage = isDEV ? lazy(() => import('src/view/pages/ui-kit')) : undefined

export const AppComp = () => {
  const { contextMenu } = useGlobalServices()

  return (
    <BrowserRouter>
      <ContextMenuContext.Provider value={contextMenu}>
        <Suspense fallback={null}>
          <Routes>
            <Route path='/' element={<StudioComp />} />
            {UiKitPage && <Route path='/ui-kit' element={<UiKitPage />} />}
            <Route path='*' element={<Navigate to='/' replace />} />
          </Routes>
        </Suspense>
        <ContextMenuComp />
      </ContextMenuContext.Provider>
    </BrowserRouter>
  )
}
