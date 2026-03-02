package com.zenith.inventory.entity;

import com.zenith.common.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "inventory")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(callSuper = true)
public class Inventory extends BaseEntity {

    @Column(nullable = false, unique = true)
    private Long productId;

    @Column(nullable = false)
    private Integer stock;

    @Column(nullable = false)
    @Builder.Default
    private Integer reserved = 0;

    @Version
    private Long version;

    /** 可售库存 = 总库存 - 已预留 */
    public Integer getAvailableStock() {
        return stock - reserved;
    }
}