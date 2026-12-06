import { useMemo, useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Spin } from "antd";
import dayjs from "dayjs";
import { collection, getDocs, query, where } from "firebase/firestore";
import Fuse from "fuse.js";
import { useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import { Button, CanAccess, Col, Row, Title, Toolbar } from "../../components";
import { firestore } from "../../firebase";
import { useDebounce, useFilters } from "../../hooks";
import { QuotationTable } from "./QuotationTable.tsx";

const FUSE_OPTIONS = {
  keys: [
    "contractNumber",
    "client.firstName",
    "client.paternalSurname",
    "client.companyName",
    "client.document.number",
    "device.brand",
    "device.model",
    "reportedIssueText",
    "analysisText",
    "solutionAndRecommendationsText",
    "quotationDetails.descriptionText",
  ],
  threshold: 0.3,
  distance: 100,
};

export function QuotationsIntegrations() {
  const navigate = useNavigate();
  const [viewType, setViewType] = useState<"grid" | "list">("list");

  const { filters, handleFilterChange, resetFilters } = useFilters({
    search: "",
    dateRange: null as [dayjs.Dayjs | null, dayjs.Dayjs | null] | null,
  });

  const debouncedSearch = useDebounce(filters.search, 500);
  const isFiltering = filters.search !== debouncedSearch;

  const { data: quotations = [], isLoading } = useQuery({
    queryKey: ["quotations"],
    queryFn: async () => {
      const q = query(
        collection(firestore, "quotations"),
        where("isDeleted", "==", false)
      );
      const snap = await getDocs(q);
      return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    },
    staleTime: 1000 * 30,
  });

  const sortedQuotations = useMemo(
    () =>
      [...quotations].sort(
        (a: any, b: any) => (b.sequenceNumber || 0) - (a.sequenceNumber || 0)
      ),
    [quotations]
  );

  const dateFilteredQuotations = useMemo(() => {
    if (!filters.dateRange?.[0] || !filters.dateRange?.[1]) {
      return sortedQuotations;
    }

    const start = filters.dateRange[0].startOf("day");
    const end = filters.dateRange[1].endOf("day");

    return sortedQuotations.filter((q: any) => {
      const dateRaw = q.createAt?.seconds ? q.createAt.toDate() : q.createAt;
      const date = dayjs(dateRaw);
      return (
        (date.isAfter(start) || date.isSame(start)) &&
        (date.isBefore(end) || date.isSame(end))
      );
    });
  }, [sortedQuotations, filters.dateRange]);

  const fuseIndex = useMemo(
    () => new Fuse(dateFilteredQuotations, FUSE_OPTIONS),
    [dateFilteredQuotations]
  );

  const filteredQuotations = useMemo(() => {
    const term = debouncedSearch.trim();
    if (!term || dateFilteredQuotations.length === 0) {
      return dateFilteredQuotations;
    }
    return fuseIndex.search(term).map((r) => r.item);
  }, [debouncedSearch, dateFilteredQuotations, fuseIndex]);

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <Row gutter={[16, 12]} justify="space-between" align="middle">
          <Col>
            <ResponsivePageTitle level={2}>Cotizaciones</ResponsivePageTitle>
          </Col>
          <Col>
            <Button
              type="primary"
              icon={<IconPlus size={18} stroke={2} />}
              size="large"
              onClick={() => navigate("/quotations/new")}
            >
              Agregar Cotización
            </Button>
          </Col>
        </Row>
      </Col>

      <Col span={24}>
        <Toolbar
          totalCount={filteredQuotations.length}
          searchText={filters.search}
          onSearchChange={(val) => handleFilterChange("search", val)}
          dateRange={filters.dateRange}
          onDateRangeChange={(dates) => handleFilterChange("dateRange", dates)}
          viewTypeValue={viewType}
          onViewChange={setViewType}
          onClear={resetFilters}
        />
      </Col>

      <Col span={24}>
        <CanAccess permission="quotes_view_all">
          <Spin
            spinning={isLoading || isFiltering}
            tip={isLoading ? "Descargando..." : "Buscando..."}
          >
            <QuotationTable
              quotations={filteredQuotations}
              quotationsLoading={isLoading}
            />
          </Spin>
        </CanAccess>
      </Col>
    </Row>
  );
}

const ResponsivePageTitle = styled(Title)`
  ${({ theme }) => css`
    margin: 0 !important;
    font-size: clamp(1.35rem, 2.5vw, 1.85rem) !important;
    font-weight: ${theme.font_weight.semibold} !important;
    line-height: 1.25 !important;
    color: ${theme.colors.fontPrimary} !important;
  `}
`;
