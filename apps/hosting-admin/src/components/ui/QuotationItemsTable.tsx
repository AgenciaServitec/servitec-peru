import React, { useEffect, useMemo } from "react";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import {
  type Control,
  Controller,
  useFieldArray,
  type UseFormSetValue,
  useWatch,
} from "react-hook-form";
import styled, { css } from "styled-components";
import { Button, Col, Input, RichTextEditor, Row } from "../ui";

interface QuotationItemsTableProps {
  name?: string;
  control: Control<any>;
  errors?: any;
  setValue: UseFormSetValue<any>;
}

interface QuotationItemRowProps {
  name: string;
  index: number;
  control: Control<any>;
  setValue: UseFormSetValue<any>;
  errors?: any;
  onRemove: () => void;
}

export const QuotationItemsTable: React.FC<QuotationItemsTableProps> = ({
  name = "quotationDetails",
  control,
  errors,
  setValue,
}) => {
  const { fields, append, remove } = useFieldArray({
    control,
    name,
  });

  const watchedItems = useWatch({
    control,
    name,
    defaultValue: [],
  });

  const grandTotal = useMemo(() => {
    if (!Array.isArray(watchedItems)) return 0;
    return watchedItems.reduce(
      (acc: number, item: any) => acc + (Number(item?.subTotal) || 0),
      0
    );
  }, [watchedItems]);

  const handleAddItem = () => {
    append({
      description: "",
      quantity: 1,
      unitPrice: 0,
      subTotal: 0,
    });
  };

  return (
    <Wrapper>
      {fields.length > 0 && (
        <ItemsList>
          {fields.map((field, index) => (
            <QuotationItemRow
              key={field.id}
              name={name}
              setValue={setValue}
              index={index}
              control={control}
              errors={errors}
              onRemove={() => remove(index)}
            />
          ))}
        </ItemsList>
      )}

      <FooterBar>
        <Button
          type="dashed"
          size="large"
          icon={<IconPlus size={18} stroke={2} />}
          onClick={handleAddItem}
        >
          Agregar ítem
        </Button>

        {fields.length > 0 && (
          <GrandTotalBadge>
            <span className="label">Total estimado</span>
            <span className="amount">S/ {grandTotal.toFixed(2)}</span>
          </GrandTotalBadge>
        )}
      </FooterBar>
    </Wrapper>
  );
};

const QuotationItemRow: React.FC<QuotationItemRowProps> = ({
  name,
  setValue,
  index,
  control,
  errors,
  onRemove,
}) => {
  const quantity = useWatch({
    control,
    name: `${name}.${index}.quantity`,
    defaultValue: 0,
  });

  const unitPrice = useWatch({
    control,
    name: `${name}.${index}.unitPrice`,
    defaultValue: 0,
  });

  useEffect(() => {
    const q = Number(quantity) || 0;
    const p = Number(unitPrice) || 0;
    const total = parseFloat((q * p).toFixed(2));

    setValue(`${name}.${index}.subTotal`, total, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }, [quantity, unitPrice, index, name, setValue]);

  return (
    <ItemCard>
      <ItemHeader>
        <ItemBadge>Ítem #{index + 1}</ItemBadge>
        <RemoveButton type="button" onClick={onRemove} title="Eliminar ítem">
          <IconTrash size={15} stroke={1.75} />
          <span>Eliminar</span>
        </RemoveButton>
      </ItemHeader>

      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Controller
            name={`${name}.${index}.description`}
            control={control}
            render={({ field: { onChange, value, name: fieldName } }) => (
              <RichTextEditor
                label="Descripción del servicio o producto"
                name={fieldName}
                value={value || ""}
                onChange={onChange}
                height="120px"
                placeholder="Detalla el servicio, repuesto o trabajo a realizar..."
                error={errors?.[name]?.[index]?.description?.message}
                required
              />
            )}
          />
        </Col>

        <Col xs={24} sm={8}>
          <Controller
            name={`${name}.${index}.quantity`}
            control={control}
            render={({ field: { onChange, value, name: fieldName } }) => (
              <Input
                label="Unidades"
                name={fieldName}
                type="number"
                value={value ?? ""}
                onChange={(e) =>
                  onChange(e.target.value ? Number(e.target.value) : "")
                }
                error={errors?.[name]?.[index]?.quantity?.message}
                required
                min={1}
              />
            )}
          />
        </Col>

        <Col xs={24} sm={8}>
          <Controller
            name={`${name}.${index}.unitPrice`}
            control={control}
            render={({ field: { onChange, value, name: fieldName } }) => (
              <Input
                label="Precio unitario (S/)"
                name={fieldName}
                type="number"
                step="0.01"
                value={value ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  onChange(val === "" ? 0 : Number(val));
                }}
                error={errors?.[name]?.[index]?.unitPrice?.message}
                required
              />
            )}
          />
        </Col>

        <Col xs={24} sm={8}>
          <Controller
            name={`${name}.${index}.subTotal`}
            control={control}
            render={({ field: { value, name: fieldName } }) => (
              <Input
                label="Subtotal (S/)"
                name={fieldName}
                type="number"
                step="0.01"
                value={value ?? 0}
                disabled
                placeholder="0.00"
              />
            )}
          />
        </Col>
      </Row>
    </ItemCard>
  );
};

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
`;

const ItemsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const ItemCard = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.bgPrimary};
    border: 1px solid ${theme.colors.border};
    border-radius: ${theme.border_radius.md};
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    transition: border-color ${theme.transitions.fast};

    &:hover {
      border-color: ${theme.colors.borderHover};
    }

    @media (max-width: 640px) {
      padding: 12px;
    }
  `}
`;

const ItemHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 10px;
    border-bottom: 1px solid ${theme.colors.divider};
  `}
`;

const ItemBadge = styled.span`
  ${({ theme }) => css`
    font-size: 12px;
    font-weight: ${theme.font_weight.semisemibold};
    color: ${theme.colors.fontSecondary};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    padding: 2px 10px;
    border-radius: ${theme.border_radius.full};
  `}
`;

const RemoveButton = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 10px;
    border-radius: ${theme.border_radius.sm};
    border: 1px solid transparent;
    background: transparent;
    color: ${theme.colors.error};
    font-size: 12px;
    font-weight: ${theme.font_weight.medium};
    cursor: pointer;
    transition: all ${theme.transitions.fast};

    &:hover {
      background: rgba(239, 68, 68, 0.1);
      border-color: rgba(239, 68, 68, 0.25);
    }
  `}
`;

const FooterBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;

  @media (max-width: 640px) {
    flex-direction: column;
    align-items: stretch;

    button {
      width: 100%;
    }
  }
`;

const GrandTotalBadge = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 14px;
    padding: 10px 16px;
    border-radius: ${theme.border_radius.md};
    background: ${theme.colors.bgTertiary};
    border: 1px solid ${theme.colors.border};
    font-variant-numeric: tabular-nums;

    .label {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: ${theme.colors.fontSecondary};
      font-weight: ${theme.font_weight.medium};
    }

    .amount {
      font-size: 18px;
      font-weight: ${theme.font_weight.semibold};
      color: #4ade80;
    }
  `}
`;
