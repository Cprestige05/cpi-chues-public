import React from 'react';
import { FileText, Download, Eye } from 'lucide-react';
import { Button } from "@/components/ui/button";
import pb from '@/lib/pocketbaseClient.js';

const DocumentPreview = ({ record, filename, label }) => {
  if (!filename) {
    return (
      <div className="flex items-center justify-between p-4 rounded-xl border border-dashed border-border bg-secondary/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-muted/20 flex items-center justify-center text-muted-foreground">
            <FileText size={20} />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{label}</p>
            <p className="text-xs text-muted-foreground">Non fourni</p>
          </div>
        </div>
      </div>
    );
  }

  const url = pb.files.getUrl(record, filename);
  const isImage = filename.match(/\.(jpeg|jpg|gif|png|webp)$/i) != null;

  return (
    <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-white shadow-sm">
      <div className="flex items-center gap-3">
        {isImage ? (
          <div className="w-10 h-10 rounded-lg overflow-hidden border border-border">
            <img src={url} alt={label} className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <FileText size={20} />
          </div>
        )}
        <div>
          <p className="text-sm font-medium text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground truncate max-w-[150px]">{filename}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" size="icon" asChild className="text-muted-foreground hover:text-primary">
          <a href={url} target="_blank" rel="noopener noreferrer">
            {isImage ? <Eye size={18} /> : <Download size={18} />}
          </a>
        </Button>
      </div>
    </div>
  );
};

export default DocumentPreview;