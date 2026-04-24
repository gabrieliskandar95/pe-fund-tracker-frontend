import { useState } from "react";
import FilterPanel from "../components/FilterPanel";
import FundTable from "../components/FundTable";
import { useFunds } from "../hooks/useFunds";

const DEFAULT_PARAMS = {
  page_size: 50,
  sort_by: "gross_asset_value",
  sort_dir: "desc",
};

export default function FundSearch() {
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState({ sort_by: "gross_asset_value", sort_dir: "desc" });

  const params = { ...DEFAULT_PARAMS, ...filters, ...sort };
  const { funds, total, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } = useFunds(params);

  const handleSortChange = (newSort) => {
    setSort(newSort);
  };

  return (
    <div style={{ display: "flex", gap: 20, padding: "20px 24px", alignItems: "flex-start", minHeight: "calc(100vh - 110px)" }}>
      <FilterPanel filters={filters} onChange={setFilters} total={isLoading ? null : total} />

      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        {isError && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "12px 16px", color: "#b91c1c", fontSize: "0.85rem" }}>
            Could not reach the API — is the backend running on port 8000?
          </div>
        )}
        <FundTable
          funds={funds}
          total={total}
          sort={sort}
          onSort={handleSortChange}
          isLoading={isLoading}
          fetchNextPage={fetchNextPage}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
        />
      </div>
    </div>
  );
}
