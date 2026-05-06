export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="error-message">
      <p>{message || '加载失败'}</p>
      {onRetry && <button onClick={onRetry} className="btn btn-secondary">重试</button>}
    </div>
  );
}
