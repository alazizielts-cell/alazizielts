import { useLocation } from 'react-router-dom';

// Wraps each route's content so it fades/slides in on mount.
// key={pathname} on the wrapper (set by the caller in App.jsx) forces React
// to remount this element on every navigation, replaying the animation.
export default function PageTransition({ children }) {
  return <div className="page-transition">{children}</div>;
}
