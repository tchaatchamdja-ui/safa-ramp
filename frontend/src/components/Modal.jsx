const Modal = ({ isOpen, title, children, onClose, hideClose }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 print:hidden p-4">
      <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg max-h-[90vh] flex flex-col">
        <h2 className="text-xl font-bold mb-4 shrink-0">{title}</h2>
        <div className="overflow-y-auto flex-1">
          {children}
        </div>
        {!hideClose && (
          <div className="mt-6 flex justify-end shrink-0">
            <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 font-medium">Fermer</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
