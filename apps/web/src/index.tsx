import 'reflect-metadata'
import { configure } from 'mobx'
import { createRoot } from 'react-dom/client'
import { Global } from 'src/global'
import { AppComp } from 'src/view/app'
import { GlobalContext } from 'src/view/hooks/use-services'

configure({ enforceActions: 'never' })

createRoot(document.getElementById('root')!).render(
  <GlobalContext.Provider value={Global.getInstance()}>
    <AppComp />
  </GlobalContext.Provider>,
)
