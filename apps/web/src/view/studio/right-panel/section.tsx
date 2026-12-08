export const SectionComp = ({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) => (
  <section className={cls()}>
    <G gap='var(--space-md)'>
      <G horizontal='minmax(0, 1fr) auto' ai='center' gap='var(--space-sm)'>
        <h2 className={cls('title')}>{title}</h2>
        {action}
      </G>
      {children}
    </G>
  </section>
)

const cls = classes(css`
  @layer local-components {
    padding: var(--space-xl);
    border-bottom: var(--border-width) solid var(--border-color);
    &-title {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-heading);
      color: var(--text-primary);
    }
  }
`)
