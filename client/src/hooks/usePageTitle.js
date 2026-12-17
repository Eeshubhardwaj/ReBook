import { useEffect } from 'react';

const usePageTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | ReBook` : 'ReBook – Used Academic Book Marketplace';
  }, [title]);
};

export default usePageTitle;
