import { Table as AntTable, type TableProps as AntTableProps } from "antd";
import styled, { css } from "styled-components";

export interface TableProps<RecordType> extends AntTableProps<RecordType> {
  // Puedes extender con props personalizadas si lo necesitas a futuro
}

export const Table = <RecordType extends object = any>({
  scroll = { x: 1200 },
  size = "middle",
  pagination,
  ...props
}: TableProps<RecordType>) => {
  const mergedPagination =
    pagination === false
      ? false
      : {
          showSizeChanger: false,
          responsive: true,
          showTotal: (total: number, range: [number, number]) =>
            `Mostrando ${range[0]}-${range[1]} de ${total}`,
          ...pagination,
        };

  return (
    <TableWrapper>
      <AntTable<RecordType>
        scroll={scroll}
        size={size}
        pagination={mergedPagination}
        {...props}
      />
    </TableWrapper>
  );
};

const TableWrapper = styled.div`
  ${({ theme }) => css`
    width: 100%;

    .ant-table {
      background: transparent;
    }

    .ant-table-container {
      background: ${theme.colors.bgSecondary};
      border: 1px solid ${theme.colors.border};
      border-radius: ${theme.border_radius.lg};
      overflow: hidden;
      box-shadow: ${theme.shadows.sm};

      table {
        min-width: 100%;
      }
    }

    .ant-table-thead > tr > th {
      background: ${theme.colors.bgTertiary};
      color: ${theme.colors.fontSecondary};
      border-bottom: 1px solid ${theme.colors.border};

      &::before {
        background-color: ${theme.colors.divider} !important;
      }
    }

    .ant-table-tbody > tr > td {
      padding: 12px 16px;
      border-bottom: 1px solid ${theme.colors.divider};
      font-size: ${theme.font_sizes.sm};
      color: ${theme.colors.fontPrimary};
      font-variant-numeric: tabular-nums;
      transition: background ${theme.transitions.fast};
    }

    .ant-table-tbody > tr:last-child > td {
      border-bottom: none;
    }

    .ant-table-tbody > tr:hover > td {
      background: ${theme.colors.bgHover} !important;
    }

    .ant-table-pagination.ant-pagination {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin: 12px 0 0 0 !important;
      padding: 10px 16px;
      background: ${theme.colors.bgSecondary};
      border: 1px solid ${theme.colors.border};
      border-radius: ${theme.border_radius.lg};
      box-shadow: ${theme.shadows.sm};

      .ant-pagination-total-text {
        margin-inline-end: auto;
        color: ${theme.colors.fontTertiary};
        font-size: 12px;
        font-variant-numeric: tabular-nums;
      }

      .ant-pagination-prev,
      .ant-pagination-next,
      .ant-pagination-item,
      .ant-pagination-jump-prev,
      .ant-pagination-jump-next {
        margin-inline-end: 0 !important;
      }

      .ant-pagination-item,
      .ant-pagination-prev .ant-pagination-item-link,
      .ant-pagination-next .ant-pagination-item-link {
        border-radius: ${theme.border_radius.sm};
        border: 1px solid ${theme.colors.border};
        background: transparent;
        color: ${theme.colors.fontSecondary};
        font-size: 12px;
        transition: all ${theme.transitions.fast};

        &:hover {
          border-color: ${theme.colors.borderHover};
          color: ${theme.colors.fontPrimary};
          background: ${theme.colors.bgHover};
        }
      }

      .ant-pagination-item-active {
        background: ${theme.colors.bgTertiary};
        border-color: ${theme.colors.primary};
        font-weight: ${theme.font_weight.semibold};

        a {
          color: ${theme.colors.primary};
        }

        &:hover {
          border-color: ${theme.colors.primary};
        }
      }

      .ant-pagination-disabled .ant-pagination-item-link {
        opacity: 0.4;
        cursor: not-allowed;

        &:hover {
          border-color: ${theme.colors.border};
          background: transparent;
        }
      }

      @media (max-width: 640px) {
        justify-content: center;
        padding: 12px;
        gap: 6px;

        .ant-pagination-total-text {
          width: 100%;
          text-align: center;
          margin-inline-end: 0;
          margin-bottom: 4px;
        }
      }
    }

    .ant-table-body::-webkit-scrollbar,
    .ant-table-content::-webkit-scrollbar {
      height: 6px;
      width: 6px;
    }

    .ant-table-body::-webkit-scrollbar-thumb,
    .ant-table-content::-webkit-scrollbar-thumb {
      background: ${theme.colors.border};
      border-radius: ${theme.border_radius.full};

      &:hover {
        background: ${theme.colors.fontTertiary};
      }
    }
  `}
`;
