import { useRef, type ComponentProps } from 'react';
import { Button } from './button';

interface FileUploadButtonProps
  extends Omit<ComponentProps<typeof Button>, 'type' | 'onClick' | 'asChild' | 'id'> {
  accept?: string;
  multiple?: boolean;
  id?: string;
  onFileSelect: (files: File[]) => void;
}

function FileUploadButton({
  accept,
  multiple,
  id,
  onFileSelect,
  disabled,
  ...props
}: FileUploadButtonProps) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button type="button" disabled={disabled} onClick={() => ref.current?.click()} {...props} />
      <input
        ref={ref}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const files = [...(e.target.files || [])];
          e.target.value = '';
          if (files.length) onFileSelect(files);
        }}
      />
    </>
  );
}

export { FileUploadButton, type FileUploadButtonProps };
