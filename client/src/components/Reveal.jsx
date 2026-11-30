import useScrollReveal from '../hooks/useScrollReveal';

export default function Reveal({ as: Element = 'div', className = '', delay = 0, children, ...props }) {
  const [ref, visible] = useScrollReveal();
  return (
    <Element
      ref={ref}
      className={`scroll-reveal${visible ? ' is-visible' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--reveal-delay': `${delay}ms`, ...props.style }}
      {...props}
    >
      {children}
    </Element>
  );
}
