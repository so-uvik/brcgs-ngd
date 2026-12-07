import React, { useEffect, useState } from "react";
import ContentPage from "../../components/ContentPage";
import RichTextViewer from "../../components/RichTextEditor/RichTextViewer";
import { getMyHomePage, type HomePage } from "../Administration/HomePage/http/homePageApi";

const HomeManagement = () => {
  const [page, setPage] = useState<HomePage | null>(null);
  const [failed, setFailed] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  useEffect(() => {
    getMyHomePage().then(setPage, (error) => {
      console.error("Error loading homepage", error);
      setFailed(true);
    });
  }, []);

  return (
    <ContentPage title="Welcome to Directory" className="home-page">
      {failed ? (
        <p>Error loading homepage</p>
      ) : !page ? (
        <p>Loading...</p>
      ) : (
        <div className="bg-white">
          {page.notice && !noticeDismissed && (
            <div id="notice-banner" className="mb-4 flex items-start justify-between gap-4 rounded-md border bg-muted p-3 text-sm">
              <p>{page.notice}</p>
              <button type="button" className="shrink-0 font-medium underline underline-offset-4" onClick={() => setNoticeDismissed(true)}>
                Dismiss
              </button>
            </div>
          )}
          <RichTextViewer content={page.content} legacyHtml={page.legacyHtml} />
        </div>
      )}
    </ContentPage>
  );
};

export default HomeManagement;
