
import React from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

const NotFoundPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col items-center justify-center p-4 text-center">
      <Helmet>
        <title>Page non trouvée | CPI Immobilier</title>
      </Helmet>
      
      <div className="max-w-md space-y-8">
        <div className="space-y-4">
          <h1 className="text-9xl font-extrabold text-primary/20 tracking-tighter">404</h1>
          <h2 className="text-3xl font-bold text-foreground tracking-tight">Page non trouvée</h2>
          <p className="text-muted-foreground text-lg">
            La page que vous recherchez n'existe pas ou a été déplacée.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
          <Button variant="outline" size="lg" className="w-full sm:w-auto gap-2" asChild>
            <Link to="/">
              <ArrowLeft size={18} />
              Retour à l'accueil
            </Link>
          </Button>
          <Button size="lg" className="w-full sm:w-auto gap-2" asChild>
            <Link to="/dashboard">
              <Home size={18} />
              Aller au tableau de bord
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
