import {
  Box,
  Crosshair,
  FlaskConical,
  Menu as MenuIcon,
  RotateCcw,
  Sparkles,
  Globe,
  Settings,
} from 'lucide-react'
import { Suspense } from 'react'
import { EditableText } from 'src/view/component/control/editable-text'
import { Menu } from 'src/view/component/control/menu'
import { Switch } from 'src/view/component/control/switch'
import { Btn } from 'src/view/component/primitive/btn'
import { Divider } from 'src/view/component/primitive/divider'
import { Lucide } from 'src/view/component/primitive/lucide'
import { useStudioServices } from 'src/view/hooks/use-services'
import { StudioPanel } from 'src/view/studio/common/studio-panel'
import { useStudioMenu } from 'src/view/studio/common/use-studio-menu'

const MobilePreviewComp = isDEV
  ? lazy(() =>
      import('src/view/studio/header/mobile-preview').then(
        ({ MobilePreviewComp }) => ({ default: MobilePreviewComp }),
      ),
    )
  : undefined

export const StudioHeaderComp = observer(() => {
  const { scene, setting, shaderParams } = useStudioServices()
  const menus = useStudioMenu()
  const [editing, setEditing] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const navigate = useNavigate()
  const actions = [
    {
      id: 'rotate',
      label: '自动旋转',
      icon: RotateCcw,
      onClick: shaderParams.toggleAutoRotate,
      active: shaderParams.autoRotate,
    },
    { id: 'camera', label: '重置相机', icon: Crosshair, onClick: scene.resetCamera },
    {
      id: 'wireframe',
      label: '线框',
      onClick: shaderParams.toggleWireframe,
      icon: Box,
      active: shaderParams.wireframe,
    },
    {
      id: 'path-tracing',
      label: '路径追踪',
      icon: Sparkles,
      onClick: scene.togglePathTracing,
      active: scene.pathTracing,
    },
    {
      id: 'environment-background',
      label: '环境背景',
      icon: Globe,
      onClick: scene.toggleEnvBackground,
      active: scene.showEnvBackground,
    },
  ]

  return (
    <>
      <G
        horizontal='auto auto auto auto auto'
        ai='center'
        gap='var(--space-xs)'
        className={cls()}>
        <G horizontal='auto auto' ai='center' gap='var(--space-xs)' fit>
          <Menu menus={menus}>
            <Btn
              size='sm'
              aria-label='命令'
              title='命令'
              icon={<Lucide icon={MenuIcon} />}
            />
          </Menu>
          <EditableText
            className={cls('name')}
            editing={editing}
            value={shaderParams.projectName || '未命名 Shader'}
            onDoubleClick={() => setEditing(true)}
            onCancel={() => setEditing(false)}
            onCommit={(value) => {
              shaderParams.projectName = value.trim()
              setEditing(false)
            }}
          />
        </G>
        <Divider orientation='vertical' length={16} space={0} />
        <G horizontal gap='var(--space-xs)' ai='center' fit>
          {actions.map(({ id, label, icon, active, onClick }) => (
            <Btn
              key={id}
              size='sm'
              active={active}
              aria-label={label}
              title={label}
              icon={<Lucide icon={icon} />}
              onClick={onClick}
            />
          ))}
        </G>
        <Divider orientation='vertical' length={16} space={0} />
        <G horizontal ai='center' gap='var(--space-xs)' fit>
          {isDEV && setting.devMode && (
            <Btn
              size='sm'
              aria-label='组件预览'
              title='组件预览'
              icon={<Lucide icon={FlaskConical} />}
              onClick={() => navigate('/ui-kit')}
            />
          )}
          {MobilePreviewComp && (
            <Suspense fallback={null}>
              <MobilePreviewComp />
            </Suspense>
          )}
          <Btn
            size='sm'
            active={showSettings}
            aria-label='设置'
            title='设置'
            icon={<Lucide icon={Settings} />}
            onClick={() => setShowSettings(!showSettings)}
          />
        </G>
      </G>
      <SettingsPanelComp show={showSettings} onShow={setShowSettings} />
    </>
  )
})

const SettingsPanelComp = observer(
  ({ show, onShow }: { show: boolean; onShow: (show: boolean) => void }) => {
    const { setting } = useStudioServices()
    return (
      <StudioPanel id='settings' show={show} onShow={onShow} title='设置' center>
        <G className={cls('settings')} gap='var(--space-md)'>
          <Switch
            label='显示帧率'
            checked={setting.showFPS}
            onChange={(value) => {
              setting.showFPS = value
            }}
          />
          <Switch
            label='抗锯齿'
            checked={setting.antialias}
            onChange={(value) => {
              setting.antialias = value
            }}
          />
          <Switch
            label='高分辨率'
            checked={setting.dpr === 2}
            onChange={(value) => {
              setting.dpr = value ? 2 : 1
            }}
          />
          {isDEV && (
            <Switch
              label='开发工具'
              checked={setting.devMode}
              onChange={(value) => {
                setting.devMode = value
              }}
            />
          )}
        </G>
      </StudioPanel>
    )
  },
)

const cls = classes(css`
  @layer local-components {
    width: fit-content;
    padding-inline: var(--space-xs);
    @media (max-width: 440px) {
      &-name {
        display: none;
      }
    }
    &-name {
      min-width: 0;
      max-width: var(--studio-header-name-max-width);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-heading);
    }
    &-settings {
      padding: var(--space-xl);
    }
  }
`)
