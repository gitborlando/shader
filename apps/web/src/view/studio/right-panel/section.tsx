export const SectionComp = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => (
  <section className={cls()}>
    <G gap='var(--space-md)'>
      <h2 className={cls('title')}>{title}</h2>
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
