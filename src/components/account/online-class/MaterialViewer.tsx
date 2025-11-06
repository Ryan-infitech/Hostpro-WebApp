"use client";
import { FC } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, ExternalLink } from "lucide-react";

interface MaterialViewerProps {
  title: string;
  description?: string;
  fileUrl: string;
  fileType: string;
}

export const MaterialViewer: FC<MaterialViewerProps> = ({
  title,
  description,
  fileUrl,
  fileType,
}) => {
  const handleDownload = () => {
    window.open(fileUrl, "_blank");
  };

  const handleView = () => {
    // Open in new tab for viewing
    window.open(fileUrl, "_blank");
  };

  const getFileTypeLabel = (type: string) => {
    const types: Record<string, string> = {
      pdf: "PDF Document",
      doc: "Word Document",
      docx: "Word Document",
      ppt: "PowerPoint",
      pptx: "PowerPoint",
      xls: "Excel",
      xlsx: "Excel",
    };
    return types[type.toLowerCase()] || type.toUpperCase();
  };

  return (
    <Card className="border rounded-xl bg-white shadow-sm">
      <CardContent className="p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-lg bg-blue-50">
            <FileText className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-gray-900 text-base mb-1">
              {title}
            </h2>
            <p className="text-xs text-gray-500">
              {getFileTypeLabel(fileType)}
            </p>
          </div>
        </div>

        {/* Description */}
        {description && (
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-700 leading-relaxed">
              {description}
            </p>
          </div>
        )}

        {/* Preview for PDF */}
        {fileType.toLowerCase() === "pdf" && (
          <div className="border rounded-lg overflow-hidden bg-gray-50">
            <iframe
              src={`${fileUrl}#toolbar=0`}
              className="w-full h-[600px]"
              title={title}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            size="sm"
            onClick={handleView}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Buka di Tab Baru
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleDownload}
            className="border-gray-300 hover:bg-gray-50"
          >
            <Download className="w-4 h-4 mr-2" />
            Unduh Materi
          </Button>
        </div>

        {/* Info */}
        <div className="text-xs text-gray-500 pt-2 border-t">
          <p>💡 Tips: Unduh materi untuk pembelajaran offline</p>
        </div>
      </CardContent>
    </Card>
  );
};
