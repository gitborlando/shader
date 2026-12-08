import { QrCode } from 'lucide-react'
import { Popover } from 'src/view/component/control/popover'
import { Select } from 'src/view/component/control/select'
import { Btn } from 'src/view/component/primitive/btn'
import { Lucide } from 'src/view/component/primitive/lucide'
import { useStudioServices } from 'src/view/hooks/use-services'

export const MobilePreviewComp = () => {
  const [open, setOpen] = useState(false)
  return (
    <Popover
      placement='bottom-end'
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Btn
          size='sm'
          active={open}
          aria-label='手机扫码预览'
          title='手机扫码预览'
          icon={<Lucide icon={QrCode} />}
        />
      }>
      {open && <PreviewQrComp />}
    </Popover>
  )
}

const PreviewQrComp = () => {
  const { scene, shaderParams } = useStudioServices()
  const [ips, setIps] = useState<string[]>([])
  const [ip, setIp] = useState('')
  const [id, setId] = useState('')
  const [qr, setQr] = useState('')
  const [error, setError] = useState('')
  const [qrError, setQrError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const sync = async () => {
      try {
        const server = await fetch('/__preview/info', { signal })
        if (!server.ok) throw new Error('无法读取局域网地址')
        const { ips }: { ips: string[] } = await server.json()
        if (!ips.length) throw new Error('没有可用的局域网地址')
        if (signal.aborted) return
        setIps(ips)
        setIp((selected) => (ips.includes(selected) ? selected : ips[0]))
        const snapshot = await shaderParams.exportSnapshot({
          background: scene.background,
          showGrid: scene.showGrid,
          showAxes: scene.showAxes,
          pathTracing: scene.pathTracing,
          pathTracerMaxSamples: scene.pathTracerMaxSamples,
          showEnvBackground: scene.showEnvBackground,
        })
        if (signal.aborted) return
        const response = await fetch('/__preview/snapshot', {
          method: 'POST',
          signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(snapshot),
        })
        if (response.status === 413) throw new Error('贴图过大，请缩小后重试')
        if (!response.ok) throw new Error('同步失败，请重试')
        const { id }: { id: string } = await response.json()
        if (!signal.aborted) setId(id)
      } catch (error) {
        if (!signal.aborted)
          setError(error instanceof Error ? error.message : '同步失败')
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    void sync()
    return () => controller.abort()
  }, [scene, shaderParams, version])

  const link = useMemo(() => {
    if (!id || !ip) return ''
    const url = new URL('/preview', window.location.origin)
    url.hostname = ip
    url.searchParams.set('id', id)
    return url.href
  }, [id, ip])

  useEffect(() => {
    if (!link) return
    let active = true
    void import('qrcode')
      .then(({ toDataURL }) => toDataURL(link, { width: 180 }))
      .then(
        (value) => {
          if (active) {
            setQr(value)
            setQrError(false)
          }
        },
        () => {
          if (active) setQrError(true)
        },
      )
    return () => {
      active = false
    }
  }, [link])

  return (
    <G className={cls()} gap='var(--space-md)'>
      <strong>同 Wi-Fi 扫码预览</strong>
      <div className={cls('code')}>
        {qr && !qrError ? (
          <img src={qr} alt='手机预览二维码' />
        ) : (
          <span role='status'>
            {error || (qrError ? '二维码生成失败' : '正在生成…')}
          </span>
        )}
      </div>
      {ips.length > 1 && (
        <Select
          size='sm'
          aria-label='局域网地址'
          options={ips.map((value) => ({ value, label: value }))}
          value={ip}
          onChange={(value) => {
            if (value !== ip) {
              setQr('')
              setIp(value)
            }
          }}
        />
      )}
      {link && (
        <a className={cls('link')} href={link} target='_blank' rel='noreferrer'>
          {link}
        </a>
      )}
      {qr && error && <span role='status'>{error}</span>}
      <Btn
        size='sm'
        variant='outline'
        disabled={loading}
        onClick={() => {
          setLoading(true)
          setError('')
          setVersion(version + 1)
        }}>
        同步当前效果
      </Btn>
    </G>
  )
}

const cls = classes(css`
  @layer local-components {
    width: min(var(--floating-panel-width), calc(100vw - 4 * var(--studio-gap)));
    font-size: var(--font-size-sm);
    &-code {
      width: min(var(--preview-qr-size), 100%);
      aspect-ratio: 1;
      justify-self: center;
      display: grid;
      place-items: center;
      background: var(--bg-subtle);
      border-radius: var(--radius-md);
      text-align: center;
      img {
        display: block;
        width: 100%;
      }
    }
    &-link {
      color: var(--text-secondary);
      overflow-wrap: anywhere;
      user-select: text;
    }
  }
`)
