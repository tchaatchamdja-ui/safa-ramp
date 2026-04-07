import { useEffect } from 'react';
import { CheckCircle, AlertTriangle, Info } from 'lucide-react';

const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const colors = {
    success: 'bg-green-100 text-green-800 border-green-500',
    error: 'bg-red-100 text-red-800 border-red-500',
    info: 'bg-blue-100 text-blue-800 border-blue-500',
  };

  return (
    <div className={`fixed bottom-4 right-4 p-4 rounded-lg border-l-4 shadow-lg flex items-center gap-3 z-50 ${colors[type]}`}>
      {type === 'success' && <CheckCircle size={20} />}
      {type === 'error' && <AlertTriangle size={20} />}
      {type === 'info' && <Info size={20} />}
      <span className="font-medium">{message}</span>
    </div>
  );
};

export default Toast;
