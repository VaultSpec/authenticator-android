package com.vaultspec.authenticator.ui.screen.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay
import com.vaultspec.authenticator.data.db.entity.TokenEntry
import com.vaultspec.authenticator.ui.component.AppIcons
import com.vaultspec.authenticator.ui.component.CategoryTabs
import com.vaultspec.authenticator.ui.component.CircleIconButton
import com.vaultspec.authenticator.ui.component.GlassSurface
import com.vaultspec.authenticator.ui.component.GroupCard
import com.vaultspec.authenticator.ui.component.GroupDivider
import com.vaultspec.authenticator.ui.component.HeroIcon
import com.vaultspec.authenticator.ui.component.SearchBar
import com.vaultspec.authenticator.ui.component.TintedButton
import com.vaultspec.authenticator.ui.component.TokenCard
import com.vaultspec.authenticator.ui.component.VaultDialog
import com.vaultspec.authenticator.ui.component.VaultScreen
import com.vaultspec.authenticator.ui.theme.LocalVaultSpecColors
import com.vaultspec.authenticator.ui.theme.VaultSpecDimens

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    onAddAccount: () -> Unit,
    onSettings: () -> Unit,
    onLocked: () -> Unit,
    viewModel: HomeViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsState()
    val extra = LocalVaultSpecColors.current
    var tokenToDelete by remember { mutableStateOf<TokenEntry?>(null) }
    var showVendorFilter by remember { mutableStateOf(false) }

    val lifecycleOwner = LocalLifecycleOwner.current
    LaunchedEffect(lifecycleOwner) {
        lifecycleOwner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) {
                viewModel.syncCloud()
                delay(30_000)
            }
        }
    }

    tokenToDelete?.let { token ->
        val name = if (token.accountName.isNotBlank()) "${token.issuer} (${token.accountName})" else token.issuer
        VaultDialog(
            title = "Delete Account?",
            message = "$name will be removed from your vault. This action cannot be undone.",
            icon = AppIcons.Trash,
            destructive = true,
            confirmText = "Delete",
            onConfirm = {
                viewModel.onDeleteToken(token)
                tokenToDelete = null
            },
            onDismiss = { tokenToDelete = null },
        )
    }

    if (showVendorFilter && state.multiAccountVendors.isNotEmpty()) {
        ModalBottomSheet(
            onDismissRequest = { showVendorFilter = false },
            containerColor = MaterialTheme.colorScheme.surface,
            shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
            dragHandle = { BottomSheetDefaults.DragHandle(color = extra.tertiaryLabel) },
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = VaultSpecDimens.ScreenPadding)
                    .padding(bottom = 32.dp),
            ) {
                Text(
                    text = "Filter by Vendor",
                    style = MaterialTheme.typography.headlineMedium,
                    modifier = Modifier.padding(bottom = 16.dp),
                )

                GroupCard {
                    VendorRow(
                        label = "Show All",
                        isSelected = state.selectedVendorFilter == null,
                        onClick = {
                            viewModel.onVendorFilterSelected(null)
                            showVendorFilter = false
                        },
                    )
                    state.multiAccountVendors.forEach { vendor ->
                        GroupDivider(startIndent = 16.dp)
                        VendorRow(
                            label = vendor,
                            isSelected = state.selectedVendorFilter.equals(vendor, ignoreCase = true),
                            onClick = {
                                viewModel.onVendorFilterSelected(vendor)
                                showVendorFilter = false
                            },
                        )
                    }
                }
            }
        }
    }

    VaultScreen {
        LazyColumn(
            contentPadding = PaddingValues(bottom = 32.dp),
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding(),
        ) {
            item {
                HeaderSection(
                    onSettings = onSettings,
                    onLock = {
                        viewModel.lock()
                        onLocked()
                    },
                    onAddAccount = onAddAccount,
                    showFilterIcon = state.multiAccountVendors.isNotEmpty(),
                    isFilterActive = state.selectedVendorFilter != null,
                    onFilterClick = { showVendorFilter = true },
                )
            }

            item {
                Spacer(modifier = Modifier.height(16.dp))
                SearchBar(
                    query = state.searchQuery,
                    onQueryChange = viewModel::onSearchQueryChange,
                    placeholder = "Search accounts",
                )
            }

            item {
                Spacer(modifier = Modifier.height(14.dp))
                CategoryTabs(
                    categories = state.categories,
                    selectedCategory = state.selectedCategory,
                    onCategorySelected = viewModel::onCategorySelected,
                )
                Spacer(modifier = Modifier.height(10.dp))
            }

            if (state.tokens.isEmpty()) {
                item {
                    EmptyState(isSearching = state.isSearching, onAddAccount = onAddAccount)
                }
            } else {
                items(
                    items = state.tokens,
                    key = { item -> item.entry.id },
                ) { item ->
                    val dismissState = rememberSwipeToDismissBoxState(
                        confirmValueChange = { value ->
                            if (value == SwipeToDismissBoxValue.StartToEnd ||
                                value == SwipeToDismissBoxValue.EndToStart
                            ) {
                                tokenToDelete = item.entry
                            }
                            false
                        },
                    )

                    SwipeToDismissBox(
                        state = dismissState,
                        backgroundContent = {
                            // Only paint delete chrome while dragging — otherwise the layer
                            // shows a permanent red wash and trash icon through the card.
                            val offset = runCatching { dismissState.requireOffset() }.getOrDefault(0f)
                            if (kotlin.math.abs(offset) < 2f) {
                                Spacer(modifier = Modifier.fillMaxSize())
                                return@SwipeToDismissBox
                            }
                            val alignment = when {
                                offset > 0f -> Alignment.CenterStart
                                else -> Alignment.CenterEnd
                            }
                            Box(
                                contentAlignment = alignment,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .padding(horizontal = VaultSpecDimens.ScreenPadding, vertical = 7.dp)
                                    .clip(VaultSpecDimens.CardShape)
                                    .background(extra.red),
                            ) {
                                Icon(
                                    imageVector = AppIcons.Trash,
                                    contentDescription = "Delete",
                                    tint = Color.White,
                                    modifier = Modifier.padding(horizontal = 24.dp),
                                )
                            }
                        },
                        enableDismissFromStartToEnd = true,
                        enableDismissFromEndToStart = true,
                    ) {
                        TokenCard(
                            issuer = item.entry.issuer,
                            accountName = item.entry.accountName,
                            code = item.code,
                            secondsRemaining = item.secondsRemaining,
                            period = item.entry.period,
                            isRevealed = !state.tapToReveal || item.entry.id in state.revealedTokenIds,
                            isHighlighted = state.highlightedTokenId == item.entry.id,
                            tapCopies = state.tapToCopy,
                            onTap = { viewModel.onTokenTap(item.entry.id, item.code) },
                            modifier = Modifier.padding(
                                horizontal = VaultSpecDimens.ScreenPadding,
                                vertical = 7.dp,
                            ),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun HeaderSection(
    onSettings: () -> Unit,
    onLock: () -> Unit,
    onAddAccount: () -> Unit,
    showFilterIcon: Boolean = false,
    isFilterActive: Boolean = false,
    onFilterClick: () -> Unit = {},
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = VaultSpecDimens.ScreenPadding)
            .padding(top = 12.dp),
    ) {
        Text(
            text = "VaultSpec",
            style = MaterialTheme.typography.displaySmall,
            color = MaterialTheme.colorScheme.onBackground,
            maxLines = 1,
            modifier = Modifier.weight(1f),
        )

        Spacer(modifier = Modifier.width(10.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            if (showFilterIcon) {
                CircleIconButton(
                    icon = AppIcons.ListFilter,
                    contentDescription = "Filter by vendor",
                    onClick = onFilterClick,
                    tint = if (isFilterActive) Color.White else MaterialTheme.colorScheme.onSurface,
                    containerColor = if (isFilterActive) MaterialTheme.colorScheme.primary
                        else LocalVaultSpecColors.current.glass,
                    bordered = !isFilterActive,
                )
            }

            CircleIconButton(
                icon = AppIcons.Lock,
                contentDescription = "Lock vault",
                onClick = onLock,
            )

            CircleIconButton(
                icon = AppIcons.Settings,
                contentDescription = "Settings",
                onClick = onSettings,
            )

            CircleIconButton(
                icon = AppIcons.Plus,
                contentDescription = "Add account",
                onClick = onAddAccount,
                tint = Color.White,
                containerColor = MaterialTheme.colorScheme.primary,
                size = 44.dp,
                bordered = false,
            )
        }
    }
}

@Composable
private fun VendorRow(
    label: String,
    isSelected: Boolean,
    onClick: () -> Unit,
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .heightIn(min = 52.dp)
            .padding(horizontal = 16.dp),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurface,
            modifier = Modifier.weight(1f),
        )
        if (isSelected) {
            Icon(
                imageVector = AppIcons.Check,
                contentDescription = "Selected",
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(22.dp),
            )
        }
    }
}

@Composable
private fun EmptyState(isSearching: Boolean, onAddAccount: () -> Unit) {
    GlassSurface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = VaultSpecDimens.ScreenPadding, vertical = 24.dp),
        shape = VaultSpecDimens.CardShape,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 32.dp, vertical = 40.dp),
        ) {
            HeroIcon(
                icon = if (isSearching) AppIcons.SearchX else AppIcons.Shield,
            )
            Spacer(modifier = Modifier.height(20.dp))
            Text(
                text = if (isSearching) "No Results" else "No Accounts Yet",
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onBackground,
                textAlign = TextAlign.Center,
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = if (isSearching) "Try a different search term."
                    else "Add your first account to start generating codes.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
            if (!isSearching) {
                Spacer(modifier = Modifier.height(24.dp))
                TintedButton(
                    text = "Add Account",
                    onClick = onAddAccount,
                    icon = AppIcons.Plus,
                    modifier = Modifier.widthIn(min = 200.dp),
                )
            }
        }
    }
}
