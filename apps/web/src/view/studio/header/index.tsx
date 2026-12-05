import {
  Box,
  Crosshair,
  FlaskConical,
  Menu as MenuIcon,
  Pause,
  Play,
  RotateCcw,
  Settings,
} from 'lucide-react'
import { Fragment } from 'react'
import { EditableText } from 'src/view/component/control/editable-text'
import { Menu } from 'src/view/component/control/menu'
import { Switch } from 'src/view/component/control/switch'
import { Btn } from 'src/view/component/primitive/btn'
import { Divider } from 'src/view/component/primitive/divider'
import { Lucide } from 'src/view/component/primitive/lucide'
import { useStudioServices } from 'src/view/hooks/use-services'
import { StudioPanel } from 'src/view/studio/common/studio-panel'
import { useStudioMenu } from 'src/view/studio/common/use-studio-menu'

export const StudioHeaderComp = observer(() => {
  const { scene, setting, shaderParams } = useStudioServices()
  const menus = useStudioMenu()
  const [editing, setEditing] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const navigate = useNavigate()
  const actions = [
    {
      id: 'playback',
      label: shaderParams.playing ? '暂停' : '播放',
      onClick: shaderParams.togglePlayback,
      icon: shaderParams.playing ? Pause : Play,
      active: shaderParams.playing,
    },
    {
      id: 'time',
      label: '重置时间',
      icon: RotateCcw,
      onClick: shaderParams.resetTime,
    },
    { id: 'camera', label: '重置相机', icon: Crosshair, onClick: scene.resetCamera },
    {
      id: 'wireframe',
      label: '线框',
      onClick: shaderParams.toggleWireframe,
      icon: Box,
      active: shaderParams.wireframe,
    },
  ]

  return (
    <G horizontal='minmax(0, 1fr) auto minmax(0, 1fr)' ai='center' className={cls()}>
      <G horizontal='auto minmax(0, 1fr)' ai='center' gap='var(--space-md)'>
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
      <G horizontal gap='var(--space-xs)' ai='center' fit>
        {actions.map(({ id, label, icon, active, onClick }, index) => (
          <Fragment key={id}>
            {index === 2 && <Divider orientation='vertical' />}
            <Btn
              size='sm'
              active={active}
              aria-label={label}
              title={label}
              icon={<Lucide icon={icon} />}
              onClick={onClick}
            />
          </Fragment>
        ))}
      </G>
      <G horizontal jc='end' ai='center' gap='var(--space-xs)'>
        {isDEV && setting.devMode && (
          <Btn
            size='sm'
            aria-label='组件预览'
            title='组件预览'
            icon={<Lucide icon={FlaskConical} />}
            onClick={() => navigate('/ui-kit')}
          />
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
      <SettingsPanelComp show={showSettings} onShow={setShowSettings} />
    </G>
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
    padding-inline: var(--space-md);
    @media (max-width: 440px) {
      &-name {
        display: none;
      }
    }
    &-name {
      min-width: 0;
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
