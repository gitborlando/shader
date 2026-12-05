import { ScrollArea } from 'src/view/component/control/scroll-area'

export const LeftPanelComp = ({ className }: { className: string }) => (
  <aside className={cx(className, cls())} aria-label='场景'>
    <G vertical='auto minmax(0, 1fr)'>
      <h2 className={cls('title')}>场景</h2>
      <ScrollArea orientation='vertical'>
        <p className={cls('empty')}>暂无场景列表</p>
      </ScrollArea>
    </G>
  </aside>
)

const cls = classes(css`
  @layer local-components {
    &-title {
      padding: var(--space-md) var(--space-xl);
      border-bottom: var(--border-width) solid var(--border-color);
      color: var(--text-primary);
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-heading);
    }
    &-empty {
      padding: var(--space-2xl) var(--space-md);
      color: var(--text-muted);
      font-size: var(--font-size-sm);
      text-align: center;
    }
  }
`)
