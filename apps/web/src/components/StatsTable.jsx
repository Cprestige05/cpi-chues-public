import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const StatsTable = ({ title, columns, data, renderRow, viewAllLink }) => {
  return (
    <div className="admin-card flex flex-col h-full overflow-hidden">
      <div className="p-5 border-b border-border flex items-center justify-between bg-white">
        <h3 className="text-lg font-bold text-text-primary">{title}</h3>
      </div>
      <div className="flex-grow overflow-auto bg-white">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              {columns.map((col, i) => (
                <TableHead key={i} className="font-bold text-text-secondary text-xs uppercase tracking-wider">
                  {col}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="text-center py-8 text-text-light">
                  Aucune donnée disponible
                </TableCell>
              </TableRow>
            ) : (
              data.map((item, index) => renderRow(item, index))
            )}
          </TableBody>
        </Table>
      </div>
      {viewAllLink && (
        <div className="p-3 border-t border-border bg-muted/20 text-center">
          <Link to={viewAllLink} className="text-sm font-bold text-primary hover:underline inline-flex items-center gap-1">
            Voir tout <ChevronRight size={16} />
          </Link>
        </div>
      )}
    </div>
  );
};

export default StatsTable;